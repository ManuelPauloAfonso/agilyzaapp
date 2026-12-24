import { auth, db } from './firebase';
import { type Lang, toLang } from './lang';
import { firstName } from './templates';

export type NotificationKind = 'messages' | 'bookings';

export type Recipient = { email: string; name: string; lang: Lang };

/**
 * Destinatário de uma notificação por email, ou `null` se não deve receber:
 * conta apagada ou desativada, email por confirmar, ou o interruptor de
 * `users/{uid}.notificationPrefs[kind]` desligado (por omissão está ligado,
 * como na app).
 */
export async function notificationRecipient(
  uid: string,
  kind: NotificationKind,
): Promise<Recipient | null> {
  const [user, profile] = await Promise.all([
    auth.getUser(uid).catch(() => null),
    db.doc(`users/${uid}`).get(),
  ]);
  if (!user?.email || !user.emailVerified || user.disabled) return null;
  const prefs = profile.get('notificationPrefs') as
    | Partial<Record<NotificationKind, boolean>>
    | undefined;
  if (prefs?.[kind] === false) return null;
  return {
    email: user.email,
    name: firstName(profile.get('name')),
    lang: toLang(profile.get('lang')),
  };
}

/** `uid` bloqueou `otherUid` (users/{uid}/blocked/{otherUid})? */
export async function hasBlocked(uid: string, otherUid: string): Promise<boolean> {
  return (await db.doc(`users/${uid}/blocked/${otherUid}`).get()).exists;
}
