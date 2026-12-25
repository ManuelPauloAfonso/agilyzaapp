import {
  collection,
  deleteField,
  doc,
  FieldPath,
  getDoc,
  getDocsFromServer,
  onSnapshot,
  type QueryConstraint,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { z } from 'zod';
import {
  encodeResidents,
  linkedResidentSchema,
  type Resident,
  residentSchema,
} from '@/features/rooms/residents';
import { callFunction } from '@/lib/callable';
import { db } from '@/lib/firebase';
import { isUnknownEmpty } from '@/lib/firestore-read';
import { type Answers, QUESTION_KEYS, type Question } from './questions';

// --- Perfil de colega de casa (privado) -------------------------------------

const { gender, age } = residentSchema.shape;

const roommateProfileSchema = z.object({
  gender: gender.catch(null),
  age: age.catch(null),
  occupation: z.enum(['student', 'working_student']).catch('student'),
  answers: z.record(z.string(), z.number()).catch({}),
});
export type RoommateProfile = Omit<z.infer<typeof roommateProfileSchema>, 'answers'> & {
  answers: Answers;
};

/** `null` se o estudante ainda não o preencheu. */
export async function fetchRoommateProfile(uid: string): Promise<RoommateProfile | null> {
  const snap = await getDoc(doc(db, 'roommateProfiles', uid));
  return snap.exists() ? roommateProfileSchema.parse(snap.data()) : null;
}

/** Os hobbies ficam em `users`, onde já se editam no perfil. */
export function saveRoommateProfile(uid: string, profile: RoommateProfile, hobbies: string[]) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'roommateProfiles', uid), { ...profile, updatedAt: serverTimestamp() });
  batch.update(doc(db, 'users', uid), { hobbies });
  return batch.commit();
}

// --- Residentes com conta ---------------------------------------------------

const residencySchema = z.object({
  id: z.string(),
  roomId: z.string(),
  roomTitle: z.string(),
  landlordName: z.string().catch(''),
  studentId: z.string(),
  studentName: z.string().catch(''),
  status: z.enum(['pending', 'active', 'declined']),
  /** Dados que o senhorio sugeriu, por confirmar. */
  suggestion: linkedResidentSchema.nullable().catch(null),
  /** O que o anúncio mostra, depois de confirmado. */
  profile: linkedResidentSchema.nullable().catch(null),
});
export type Residency = z.infer<typeof residencySchema>;

/** Do senhorio, num quarto; ou do estudante, em todas as casas. */
export type ResidencyFilter = { landlordId: string; roomId: string } | { studentId: string };

const residenciesQuery = (filter: ResidencyFilter) => {
  const constraints: QueryConstraint[] = Object.entries(filter).map(([field, value]) =>
    where(field, '==', value),
  );
  return query(collection(db, 'residencies'), ...constraints);
};

const toResidencies = (docs: { id: string; data: () => unknown }[]): Residency[] =>
  docs
    .map((d) => residencySchema.parse({ id: d.id, ...(d.data() as object) }))
    .sort((a, b) => a.studentName.localeCompare(b.studentName));

export const fetchResidencies = async (filter: ResidencyFilter) =>
  toResidencies((await getDocsFromServer(residenciesQuery(filter))).docs);

export const subscribeResidencies = (
  filter: ResidencyFilter,
  onNext: (residencies: Residency[]) => void,
) =>
  onSnapshot(
    residenciesQuery(filter),
    (snap) => {
      if (!isUnknownEmpty(snap)) onNext(toResidencies(snap.docs));
    },
    // O erro chega ao ecrã pelo queryFn.
    (error) => {
      if (__DEV__) console.warn('[residencies] onSnapshot', error);
    },
  );

const foundStudents = z.object({
  students: z.array(
    z.object({ id: z.string(), name: z.string(), university: z.string(), course: z.string() }),
  ),
});
export type FoundStudent = z.infer<typeof foundStudents>['students'][number];

/** Sem `roomId`, o quarto ainda está a ser publicado. */
export const searchStudents = async (roomId: string | undefined, name: string) =>
  foundStudents.parse(await callFunction('searchStudents', roomId ? { roomId, name } : { name }))
    .students;

export const addResident = (input: {
  roomId: string;
  studentId: string;
  suggestion?: Omit<Resident, 'consent'>;
}) => callFunction('addResident', input);

export const answerResidency = (residencyId: string, accept: boolean) =>
  callFunction('answerResidency', { residencyId, accept });

export const removeResident = (residencyId: string) =>
  callFunction('removeResident', { residencyId });

/**
 * Residentes sem conta. O perfil anónimo fica no próprio anúncio; os hábitos, em
 * `residentHabits`, que só o senhorio lê. `habits`: a pessoa que mudou (`answers`
 * a `null` apaga-a).
 */
export function saveManualResidents({
  roomId,
  ownerId,
  residents,
  habits,
}: {
  roomId: string;
  ownerId: string;
  residents: Resident[];
  habits: { key: string; answers: Answers | null } | null;
}) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'rooms', roomId), {
    residents: encodeResidents(residents),
    updatedAt: serverTimestamp(),
  });
  if (habits) {
    batch.set(
      doc(db, 'residentHabits', roomId),
      { ownerId, answers: { [habits.key]: habits.answers ?? deleteField() } },
      // Só esta pessoa: as respostas das outras ficam como estão no servidor.
      { mergeFields: ['ownerId', new FieldPath('answers', habits.key)] },
    );
  }
  return batch.commit();
}

const residentHabits = z.record(z.string(), z.record(z.string(), z.number())).catch({});

/** Senhorio: hábitos dos residentes sem conta, por `key`. */
export async function fetchResidentHabits(roomId: string): Promise<Record<string, Answers>> {
  const snap = await getDoc(doc(db, 'residentHabits', roomId));
  return residentHabits.parse(snap.data()?.answers ?? {});
}

// --- Compatibilidade --------------------------------------------------------

const questions = z
  .array(z.string())
  .transform((keys) => keys.filter((k): k is Question => (QUESTION_KEYS as string[]).includes(k)));
const comparison = z.object({
  /** O match com cada pessoa, pela `key` do anúncio. */
  residents: z.array(
    z.object({ key: z.string(), known: z.boolean(), same: questions, adapt: questions }),
  ),
  /** Quem está a ver também vive nesta casa. */
  me: z.string().nullable(),
});
export type ResidentHabitsMatch = z.infer<typeof comparison>['residents'][number];

export const compareRoommates = async (roomId: string) =>
  comparison.parse(await callFunction('compareRoommates', { roomId }));
