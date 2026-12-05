import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';

// `catch` tolera o instante em que `serverTimestamp()` ainda não foi resolvido
// pelo servidor (o onSnapshot vê o campo como null momentaneamente).
const date = z
  .instanceof(Timestamp)
  .transform((t) => t.toDate())
  .catch(() => new Date());

// Data que pode ser null (ex.: uma conversa ainda sem mensagens).
const nullableDate = z
  .instanceof(Timestamp)
  .transform((t) => t.toDate())
  .nullable()
  .catch(null);

export const conversationSchema = z.object({
  id: z.string(),
  roomId: z.string(),
  room: z.object({
    title: z.string(),
    area: z.string(),
    pricePerMonth: z.number(),
    photo: z.string().catch(''),
  }),
  ownerId: z.string(),
  tenantId: z.string(),
  members: z.array(z.string()).catch([]),
  participants: z
    .record(
      z.string(),
      z.object({
        name: z.string(),
        photoURL: z.string().url().nullable().catch(null),
      }),
    )
    .catch({}),
  lastMessage: z
    .object({
      text: z.string(),
      senderId: z.string(),
      createdAt: date,
    })
    .nullable()
    .catch(null),
  // Campos para calcular "não lida" (lastMessageAt > lastReadAt[uid] e
  // lastSenderId != uid) sem depender do contador `unread` legado.
  lastMessageAt: nullableDate,
  lastSenderId: z.string().catch(''),
  lastReadAt: z.record(z.string(), date).catch({}),
  updatedAt: date,
  unread: z.record(z.string(), z.number()).catch({}),
});
export type Conversation = z.infer<typeof conversationSchema>;

export const messageSchema = z.object({
  id: z.string(),
  senderId: z.string(),
  text: z.string(),
  type: z.enum(['text', 'system']).catch('text'),
  createdAt: date,
});
export type Message = z.infer<typeof messageSchema>;

/** O participante que não é o utilizador atual (nome/foto/uid para a UI). */
export function otherParticipant(conversation: Conversation, myUid: string) {
  const otherUid = conversation.members.find((m) => m !== myUid);
  if (!otherUid) return null;
  const p = conversation.participants[otherUid];
  return p ? { uid: otherUid, name: p.name, photoURL: p.photoURL } : null;
}

/** Número de mensagens não lidas do utilizador atual. */
export function myUnread(conversation: Conversation, myUid: string) {
  return conversation.unread[myUid] ?? 0;
}

/**
 * A conversa está "não lida" para `myUid`? Regra: a última mensagem foi enviada
 * por outra pessoa (`lastSenderId != uid`) e ainda não foi lida
 * (`lastMessageAt > lastReadAt[uid]`). Para conversas antigas (sem `lastReadAt`)
 * cai no contador `unread` legado.
 */
export function isConversationUnread(conversation: Conversation, myUid: string): boolean {
  const lastAt = conversation.lastMessageAt;
  if (!lastAt) {
    return (conversation.unread[myUid] ?? 0) > 0;
  }
  if (!conversation.lastSenderId || conversation.lastSenderId === myUid) return false;
  const lastRead = conversation.lastReadAt[myUid];
  if (!lastRead) return true;
  return lastAt.getTime() > lastRead.getTime();
}
