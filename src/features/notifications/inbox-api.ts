import {
  collection,
  doc,
  getDocs,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';

import { type InboxNotification, toInboxNotification } from './inbox';

/** Quantas notificações a lista mostra (as mais recentes). */
export const INBOX_LIMIT = 50;

export const inboxRef = (uid: string) => collection(db, 'users', uid, 'notifications');

export const inboxQuery = (uid: string) =>
  query(inboxRef(uid), orderBy('createdAt', 'desc'), limit(INBOX_LIMIT));

export const unreadQuery = (uid: string) => query(inboxRef(uid), where('read', '==', false));

export async function fetchInbox(uid: string): Promise<InboxNotification[]> {
  const snap = await getDocsFromServer(inboxQuery(uid));
  return snap.docs.map((d) => toInboxNotification(d.id, d.data()));
}

export async function markNotificationRead(uid: string, id: string): Promise<void> {
  await updateDoc(doc(inboxRef(uid), id), { read: true });
}

/** Marca todas as por ler (em lotes de 500, o máximo de um batch). */
export async function markAllNotificationsRead(uid: string): Promise<void> {
  const snap = await getDocs(unreadQuery(uid));
  for (let i = 0; i < snap.docs.length; i += 500) {
    const batch = writeBatch(db);
    for (const d of snap.docs.slice(i, i + 500)) batch.update(d.ref, { read: true });
    await batch.commit();
  }
}
