import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

export type NotificationKind = 'messages' | 'bookings';

export type PushData = { url: string; [key: string]: unknown };

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

/**
 * Envia uma notificação push a `toUid` via Expo Push Service (a partir do
 * cliente, sem Cloud Functions).
 *
 * - Não envia se o destinatário bloqueou o remetente.
 * - Respeita `users/{toUid}.notificationPrefs` (o `kind` escolhe o interruptor).
 * - Lê `pushTokens/{toUid}.tokens` e faz um POST por token.
 * - Nunca lança erro: a falha do envio não pode bloquear a ação principal.
 */
export async function sendPush(
  toUid: string,
  title: string,
  body: string,
  data: PushData,
  kind: NotificationKind = 'messages',
): Promise<void> {
  try {
    // 0. Nunca notificar quem bloqueou o remetente (users/{toUid}/blocked/{eu}).
    const fromUid = auth.currentUser?.uid;
    if (!fromUid || fromUid === toUid) return;
    const blockedSnap = await getDoc(doc(db, 'users', toUid, 'blocked', fromUid));
    if (blockedSnap.exists()) return;

    // 1. Respeitar as preferências do destinatário.
    const userSnap = await getDoc(doc(db, 'users', toUid));
    const prefs = userSnap.data()?.notificationPrefs as
      | { messages?: boolean; bookings?: boolean }
      | undefined;
    if (prefs) {
      const enabled = kind === 'messages' ? prefs.messages !== false : prefs.bookings !== false;
      if (!enabled) return;
    }

    // 2. Ler os tokens de push do destinatário.
    const tokenSnap = await getDoc(doc(db, 'pushTokens', toUid));
    const tokens = (tokenSnap.data()?.tokens as string[] | undefined) ?? [];
    if (tokens.length === 0) return;

    // 3. Enviar para cada token; a falha de um não impede os restantes.
    await Promise.allSettled(
      tokens.map((to) =>
        fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to,
            title,
            body,
            data,
            sound: 'default',
            // Entrega logo, mesmo com o Android em poupança de energia.
            priority: 'high',
            channelId: 'default',
          }),
        }),
      ),
    );
  } catch {
    // Falha silenciosa: nunca bloquear a ação principal.
  }
}
