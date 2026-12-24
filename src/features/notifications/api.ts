import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  arrayRemove,
  arrayUnion,
  deleteField,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { Language } from '@/i18n';
import { db } from '@/lib/firebase';
import { DEFAULT_NOTIFICATION_PREFS, type NotificationPrefs } from './schemas';

/**
 * Regista o token FCM deste dispositivo em `pushTokens/{uid}.fcmTokens` (um
 * utilizador pode ter vários dispositivos; `arrayUnion` evita duplicados). Só o
 * dono lê e escreve este documento; o envio é feito pelas Cloud Functions.
 * Apaga também o campo `tokens` antigo (tokens do Expo Push).
 */
export async function registerPushToken(uid: string, token: string): Promise<void> {
  await setDoc(
    doc(db, 'pushTokens', uid),
    { fcmTokens: arrayUnion(token), tokens: deleteField(), updatedAt: serverTimestamp() },
    { merge: true },
  );
}

/** Remove o token deste dispositivo (logout / troca de dispositivo). */
export async function unregisterPushToken(uid: string, token: string): Promise<void> {
  const ref = doc(db, 'pushTokens', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  await updateDoc(ref, { fcmTokens: arrayRemove(token), updatedAt: serverTimestamp() });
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

/**
 * Guarda a língua deste telemóvel em `users/{uid}.lang`, para as notificações e
 * os emails do servidor. Só escreve quando muda.
 */
export async function saveLanguage(uid: string, lang: Language): Promise<void> {
  const key = `language:${uid}`;
  if ((await AsyncStorage.getItem(key).catch(() => null)) === lang) return;
  await setDoc(doc(db, 'users', uid), { lang }, { merge: true });
  await AsyncStorage.setItem(key, lang).catch(() => {});
}
