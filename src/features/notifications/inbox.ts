import { t } from '@/i18n';
import { notificationHref } from './routes';

/** Notificação guardada em `users/{uid}/notifications` (escrita por `sendPush`). */
export type InboxNotification = {
  id: string;
  title: string;
  body: string;
  /** Caminho do link externo sem `/app`, ex.: `/reserva/abc`. */
  path: string;
  type: string;
  read: boolean;
  createdAt: Date;
};

export function toInboxNotification(id: string, data: Record<string, unknown>): InboxNotification {
  const text = (key: string) => (typeof data[key] === 'string' ? (data[key] as string) : '');
  const createdAt = data.createdAt as { toDate?: () => Date } | null | undefined;
  return {
    id,
    title: text('title'),
    body: text('body'),
    path: text('path'),
    type: text('type') || 'other',
    read: data.read === true,
    // Acabada de criar, o servidor ainda não preencheu a data.
    createdAt: createdAt?.toDate?.() ?? new Date(),
  };
}

/** Ecrã a abrir e texto do botão. */
export function inboxAction(n: Pick<InboxNotification, 'path' | 'type'>) {
  const href = n.path ? notificationHref({ url: `/app${n.path}` }) : undefined;
  if (!href) return undefined;
  const label =
    n.type === 'message' || n.type === 'match'
      ? t('Abrir conversa')
      : n.type === 'booking_decision'
        ? t('Ver resposta')
        : n.type === 'match_interest'
          ? t('Ver estudantes')
          : n.type === 'match_invite'
            ? t('Ver quarto')
            : n.type.startsWith('booking')
              ? t('Ver proposta')
              : t('Abrir');
  return { href, label };
}
