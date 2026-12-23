import type { Message } from './schemas';

export type Receipt = 'read' | 'sent';

/**
 * Recibos a mostrar: "Lida" na última mensagem minha que a outra pessoa já viu
 * e "Enviada" na última, se ainda não a viu (como no iMessage, sem repetir em
 * todas). `messages` vem da mais recente para a mais antiga.
 */
export function messageReceipts(
  messages: Pick<Message, 'id' | 'senderId' | 'type' | 'createdAt'>[],
  myUid: string,
  otherLastReadAt: Date | undefined,
): Map<string, Receipt> {
  const receipts = new Map<string, Receipt>();
  const mine = messages.filter((m) => m.type === 'text' && m.senderId === myUid);
  const read = otherLastReadAt
    ? mine.find((m) => m.createdAt.getTime() <= otherLastReadAt.getTime())
    : undefined;
  if (mine[0] && mine[0] !== read) receipts.set(mine[0].id, 'sent');
  if (read) receipts.set(read.id, 'read');
  return receipts;
}
