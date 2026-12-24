import {
  collection,
  doc,
  getDoc,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { z } from 'zod';
import { type Room, roomSchema } from '@/features/rooms/schemas';
import { t } from '@/i18n';
import { db, functions } from '@/lib/firebase';
import { isUnknownEmpty } from '@/lib/firestore-read';
import {
  type Candidate,
  candidateSchema,
  type Match,
  type MatchStatus,
  matchSchema,
  matchStatusSchema,
  type Preferences,
  preferencesSchema,
} from './schemas';
import { cityKey } from './score';

const TIMEOUT_MS = 20_000;
/** Quartos avaliados para o match (os mais recentes). */
const ROOMS_LIMIT = 200;

/**
 * Chama uma função do match. As recusas esperadas trazem a mensagem em português, traduzida aqui;
 * falhas de rede ou do servidor ficam com um texto genérico.
 */
async function call(name: string, data: object): Promise<unknown> {
  try {
    return (await httpsCallable(functions, name, { timeout: TIMEOUT_MS })(data)).data;
  } catch (error) {
    const { code = '', message } = error as { code?: string; message?: string };
    const expected = [
      'functions/failed-precondition',
      'functions/permission-denied',
      'functions/not-found',
      'functions/resource-exhausted',
      'functions/unauthenticated',
    ];
    if (!expected.includes(code) || !message) throw new Error(t('Ocorreu um erro. Tente de novo.'));
    throw Object.assign(new Error(t(message)), { final: true });
  }
}

export async function fetchPreferences(uid: string): Promise<Preferences | null> {
  const snap = await getDoc(doc(db, 'studentPreferences', uid));
  return snap.exists() ? preferencesSchema.parse(snap.data()) : null;
}

export async function savePreferences(uid: string, prefs: Preferences): Promise<void> {
  await setDoc(doc(db, 'studentPreferences', uid), {
    ...prefs,
    cityKey: cityKey(prefs.city),
    moveInDate: Timestamp.fromDate(prefs.moveInDate),
    updatedAt: serverTimestamp(),
  });
}

export type MatchSide = 'student' | 'landlord';

const matchesQuery = (uid: string, side: MatchSide) =>
  query(
    collection(db, 'matches'),
    where(side === 'student' ? 'studentId' : 'landlordId', '==', uid),
  );

/** Mais recentes primeiro (ordenado aqui para não precisar de um índice). */
const toMatches = (docs: { id: string; data: () => unknown }[]): Match[] =>
  docs
    .map((d) => matchSchema.parse({ id: d.id, ...(d.data() as object) }))
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

export async function fetchMatches(uid: string, side: MatchSide): Promise<Match[]> {
  return toMatches((await getDocsFromServer(matchesQuery(uid, side))).docs);
}

export function subscribeMatches(
  uid: string,
  side: MatchSide,
  onNext: (matches: Match[]) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    matchesQuery(uid, side),
    (snap) => {
      if (!isUnknownEmpty(snap)) onNext(toMatches(snap.docs));
    },
    onError,
  );
}

/** Quartos disponíveis para avaliar (a cidade é comparada sem acentos no `score`). */
export async function fetchRoomsToMatch(): Promise<Room[]> {
  const snap = await getDocsFromServer(
    query(
      collection(db, 'rooms'),
      where('status', '==', 'available'),
      orderBy('createdAt', 'desc'),
      limit(ROOMS_LIMIT),
    ),
  );
  return snap.docs.map((d) => roomSchema.parse({ id: d.id, ...d.data() }));
}

export async function fetchCandidates(roomId: string): Promise<Candidate[]> {
  const data = await call('findCompatibleStudents', { roomId });
  return z.object({ students: z.array(candidateSchema) }).parse(data).students;
}

const toStatus = (data: unknown): MatchStatus =>
  z.object({ status: matchStatusSchema }).parse(data).status;

export const setRoomInterest = async (roomId: string, interested: boolean) =>
  toStatus(await call('setRoomInterest', { roomId, interested }));

export const inviteStudent = async (roomId: string, studentId: string) =>
  toStatus(await call('inviteStudent', { roomId, studentId }));
