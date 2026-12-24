import { collection, getDocsFromServer, onSnapshot, query, where } from 'firebase/firestore';
import { z } from 'zod';
import { callFunction } from '@/lib/callable';
import { db } from '@/lib/firebase';
import { isUnknownEmpty } from '@/lib/firestore-read';
import { type Match, type MatchStatus, matchSchema, matchStatusSchema } from './schemas';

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

const toStatus = (data: unknown): MatchStatus =>
  z.object({ status: matchStatusSchema }).parse(data).status;

export const setRoomInterest = async (roomId: string, interested: boolean) =>
  toStatus(await callFunction('setRoomInterest', { roomId, interested }));

export const inviteStudent = async (roomId: string, studentId: string) =>
  toStatus(await callFunction('inviteStudent', { roomId, studentId }));
