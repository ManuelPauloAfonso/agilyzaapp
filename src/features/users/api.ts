import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { z } from 'zod';
import { callFunction } from '@/lib/callable';
import { db } from '@/lib/firebase';
import { avatarUrl } from './avatar-url';
import {
  type PublicProfile,
  publicProfileSchema,
  type UserProfile,
  type UserProfileInput,
  userProfileSchema,
} from './schemas';

/** O próprio perfil: `users/{uid}` só se lê com a sessão dessa pessoa. */
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  return userProfileSchema.parse({
    ...data,
    createdAt: data.createdAt?.toDate?.() ?? new Date(),
    acceptedTermsAt: data.acceptedTermsAt?.toDate?.() ?? undefined,
  });
}

/** Perfil de quem já tem conversa ou proposta comigo, sem dados privados. */
export const fetchPublicProfile = async (uid: string): Promise<PublicProfile> =>
  publicProfileSchema.parse(await callFunction('userProfile', { uid }));

/**
 * O Firestore rejeita campos `undefined` (ex.: `photoURL` de quem cria conta com
 * email ou Apple): tira-os antes de escrever.
 */
export function withoutUndefined<T extends object>(data: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined),
  ) as Partial<T>;
}

export async function saveUserProfile(uid: string, input: UserProfileInput) {
  const ref = doc(db, 'users', uid);
  const existing = await getDoc(ref);
  // createdAt só é definido na criação; em atualizações preserva-se o original.
  // Numa atualização, um campo `undefined` foi limpo pelo utilizador: apaga-o.
  const data = existing.exists()
    ? Object.fromEntries(
        Object.entries(input).map(([key, value]) => [
          key,
          value === undefined ? deleteField() : value,
        ]),
      )
    : { ...withoutUndefined(input), createdAt: serverTimestamp() };
  await setDoc(ref, data, { merge: true });
  return input;
}

const companySchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('found'), name: z.string() }),
  z.object({ status: z.literal('not_found') }),
  z.object({ status: z.literal('unknown') }),
]);

/** Nome oficial da empresa de um NIF (registo europeu do IVA). */
export const fetchCompany = async (nif: string) =>
  companySchema.parse(await callFunction('lookupCompany', { nif }));

/** Nome + URL de foto (avatar) que identifica o utilizador nas coleções desnormalizadas. */
export function profileIdentity(input: UserProfileInput): {
  name: string;
  photoURL: string | null;
} {
  return {
    name: input.name,
    photoURL: avatarUrl(input.photo, input.photoURL),
  };
}

/**
 * Propaga o nome e a foto (atualizados no perfil) para as cópias
 * desnormalizadas onde a identidade do utilizador aparece:
 *  - conversas (`participants.{uid}`)
 *  - pedidos de reserva em que é o estudante (`student`)
 *  - quartos de que é dono (`ownerName` / `ownerPhotoURL`)
 *
 * Usa um único batch (atómico). Se nada for alterado, não escreve.
 */
export async function propagateProfileIdentity(uid: string, input: UserProfileInput) {
  const identity = profileIdentity(input);
  const batch = writeBatch(db);
  let writes = 0;

  const conversations = await getDocs(
    query(collection(db, 'conversations'), where('members', 'array-contains', uid)),
  );
  for (const snap of conversations.docs) {
    batch.update(snap.ref, {
      [`participants.${uid}.name`]: identity.name,
      [`participants.${uid}.photoURL`]: identity.photoURL,
    });
    writes += 1;
  }

  const bookings = await getDocs(query(collection(db, 'bookings'), where('studentId', '==', uid)));
  for (const snap of bookings.docs) {
    batch.update(snap.ref, {
      'student.name': identity.name,
      'student.photoURL': identity.photoURL,
    });
    writes += 1;
  }

  const rooms = await getDocs(query(collection(db, 'rooms'), where('ownerId', '==', uid)));
  for (const snap of rooms.docs) {
    batch.update(snap.ref, {
      ownerName: identity.name,
      ownerPhotoURL: identity.photoURL,
    });
    writes += 1;
  }

  if (writes > 0) await batch.commit();
}
