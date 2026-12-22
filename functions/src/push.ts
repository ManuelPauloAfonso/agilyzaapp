import { FieldValue } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { logger } from 'firebase-functions/v2';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

import { db } from './firebase';
import { buildMessage, type Push, STALE_TOKEN_ERRORS } from './push-message';
import { hasBlocked, type NotificationKind } from './recipients';

/**
 * Notificações push por FCM (os tokens estão em `pushTokens/{uid}.fcmTokens`,
 * registados pela app). `data.url` leva o caminho do link externo
 * (`/app/chat/<id>`, `/app/reserva/<id>`): a app traduz para o ecrã certo com
 * `resolveAppLink`, quer a app esteja fechada, em segundo plano ou aberta.
 */

/**
 * Envia a `uid` em todos os dispositivos. Respeita
 * `users/{uid}.notificationPrefs[kind]` (ligado por omissão) e apaga os tokens
 * inválidos. Nunca lança erro: uma push falhada não deve repetir o evento.
 */
export async function sendPush(uid: string, kind: NotificationKind, push: Push): Promise<void> {
  try {
    const [profile, tokensDoc] = await Promise.all([
      db.doc(`users/${uid}`).get(),
      db.doc(`pushTokens/${uid}`).get(),
    ]);
    const prefs = profile.get('notificationPrefs') as
      | Partial<Record<NotificationKind, boolean>>
      | undefined;
    if (prefs?.[kind] === false) return;

    const tokens = (tokensDoc.get('fcmTokens') as unknown[] | undefined)?.filter(
      (t): t is string => typeof t === 'string' && t.length > 0,
    );
    if (!tokens?.length) return;

    const response = await getMessaging().sendEachForMulticast({ tokens, ...buildMessage(push) });

    const stale = response.responses.flatMap((r, i) =>
      !r.success && r.error && STALE_TOKEN_ERRORS.has(r.error.code) ? [tokens[i]] : [],
    );
    if (stale.length > 0) {
      await tokensDoc.ref.update({ fcmTokens: FieldValue.arrayRemove(...stale) });
    }
  } catch (error) {
    logger.error('sendPush', kind, error instanceof Error ? error.message : error);
  }
}

type MessageDoc = { senderId?: string; text?: string; type?: string };
type ConversationDoc = {
  members?: string[];
  participants?: Record<string, { name?: string }>;
};

/** Mensagem nova numa conversa → push ao outro membro. */
export const onMessageCreated = onDocumentCreated(
  'conversations/{conversationId}/messages/{messageId}',
  async (event) => {
    const message = event.data?.data() as MessageDoc | undefined;
    // As mensagens de sistema (decisão do pedido) já têm a push da reserva.
    if (!message?.senderId || message.type !== 'text') return;

    const { conversationId } = event.params;
    const conversation = (await db.doc(`conversations/${conversationId}`).get()).data() as
      | ConversationDoc
      | undefined;
    const to = conversation?.members?.find((uid) => uid !== message.senderId);
    if (!to || (await hasBlocked(to, message.senderId))) return;

    const senderName = conversation?.participants?.[message.senderId]?.name?.trim() || 'Alguém';
    await sendPush(to, 'messages', {
      title: `Nova mensagem de ${senderName}`,
      body: message.text ?? '',
      path: `/chat/${conversationId}`,
      data: { type: 'message', conversationId },
    });
  },
);
