import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { DEFAULT_NOTIFICATION_PREFS, type NotificationPrefs } from './schemas';

/**
 * Regista (ou adiciona) um token de push para o utilizador em
 * `pushTokens/{uid}`. Um utilizador pode ter vários dispositivos.
 */
export async function registerPushToken(uid: string, token: string): Promise<void> {
  const ref = doc(db, 'pushTokens', uid);
  const snap = await getDoc(ref);
  const existing = snap.exists() ? ((snap.data().tokens as string[] | undefined) ?? []) : [];
  if (existing.includes(token)) return;
  await setDoc(ref, { tokens: [...existing, token], updatedAt: serverTimestamp() });
}

/** Remove o token de push do utilizador (logout / troca de dispositivo). */
export async function unregisterPushToken(uid: string, token: string): Promise<void> {
  const ref = doc(db, 'pushTokens', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const existing = (snap.data().tokens as string[] | undefined) ?? [];
  const tokens = existing.filter((t) => t !== token);
  if (tokens.length === 0) {
    await deleteDoc(ref);
  } else {
    await setDoc(ref, { tokens, updatedAt: serverTimestamp() });
  }
}

/** Lê as preferências de notificação (users/{uid}.notificationPrefs). */
export async function fetchNotificationPrefs(uid: string): Promise<NotificationPrefs> {
  const snap = await getDoc(doc(db, 'users', uid));
  const prefs = snap.data()?.notificationPrefs as Partial<NotificationPrefs> | undefined;
  return prefs ? { ...DEFAULT_NOTIFICATION_PREFS, ...prefs } : DEFAULT_NOTIFICATION_PREFS;
}

/** Guarda as preferências de notificação (merge no documento do utilizador). */
export async function saveNotificationPrefs(uid: string, prefs: NotificationPrefs): Promise<void> {
  await setDoc(doc(db, 'users', uid), { notificationPrefs: prefs }, { merge: true });
}
