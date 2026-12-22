import { Timestamp } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/v2';
import { onSchedule } from 'firebase-functions/v2/scheduler';

import { appLink, RESEND_API_KEY } from './config';
import { db } from './firebase';
import { sendEmail } from './mail';
import { hasBlocked, notificationRecipient } from './recipients';
import { type DigestConversation, unreadDigest } from './templates';

const HOUR_MS = 60 * 60_000;
const DAY_MS = 24 * HOUR_MS;

type ConversationDoc = {
  members?: string[];
  room?: { title?: string };
  participants?: Record<string, { name?: string }>;
  lastSenderId?: string;
  lastMessageAt?: Timestamp | null;
  lastReadAt?: Record<string, Timestamp>;
  unread?: Record<string, number>;
};

/**
 * Resumo diário (19h de Lisboa) das mensagens por ler. Conta as conversas cuja
 * última mensagem chegou entre há 25 h e há 1 h (a última hora fica para o dia
 * seguinte, para dar tempo de ler pelo push) e que o destinatário ainda não
 * abriu. Respeita `notificationPrefs.messages` e os bloqueios.
 */
export const sendUnreadDigest = onSchedule(
  {
    schedule: 'every day 19:00',
    timeZone: 'Europe/Lisbon',
    secrets: [RESEND_API_KEY],
    timeoutSeconds: 540,
  },
  async (event) => {
    const until = Date.now() - HOUR_MS;
    const snap = await db
      .collection('conversations')
      .where('lastMessageAt', '>=', Timestamp.fromMillis(until - DAY_MS))
      .where('lastMessageAt', '<', Timestamp.fromMillis(until))
      .get();

    // Por destinatário: as conversas com mensagens por ler.
    const byUser = new Map<string, { conversation: DigestConversation; senderId: string }[]>();
    for (const doc of snap.docs) {
      const c = doc.data() as ConversationDoc;
      const senderId = c.lastSenderId;
      const lastAt = c.lastMessageAt?.toMillis();
      if (!senderId || !lastAt) continue;
      for (const uid of c.members ?? []) {
        if (uid === senderId) continue;
        const readAt = c.lastReadAt?.[uid]?.toMillis() ?? 0;
        if (readAt >= lastAt) continue;
        const list = byUser.get(uid) ?? [];
        list.push({
          senderId,
          conversation: {
            name: c.participants?.[senderId]?.name ?? 'Alguém',
            roomTitle: c.room?.title ?? 'Quarto',
            count: Math.max(c.unread?.[uid] ?? 1, 1),
          },
        });
        byUser.set(uid, list);
      }
    }

    // Um dia por execução: a chave evita o mesmo resumo duas vezes se repetir.
    const day = new Date(event.scheduleTime).toISOString().slice(0, 10);
    let sent = 0;
    // Um a um, para não passar o limite de pedidos por segundo da Resend.
    for (const [uid, items] of byUser) {
      try {
        const blocked = await Promise.all(items.map((i) => hasBlocked(uid, i.senderId)));
        const conversations = items
          .filter((_, i) => !blocked[i])
          .map((i) => i.conversation)
          .sort((a, b) => b.count - a.count);
        if (conversations.length === 0) continue;
        const to = await notificationRecipient(uid, 'messages');
        if (!to) continue;
        await sendEmail(
          to.email,
          unreadDigest({ name: to.name, conversations, link: appLink('/mensagens') }),
          { idempotencyKey: `digest/${uid}/${day}`, tag: 'unread-digest' },
        );
        sent += 1;
      } catch (error) {
        logger.error('sendUnreadDigest', uid, error instanceof Error ? error.message : error);
      }
    }
    logger.info('sendUnreadDigest', { candidates: byUser.size, sent });
  },
);
