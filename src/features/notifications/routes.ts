import { resolveAppLink } from '@/features/linking/resolve';

/**
 * Ecrã a abrir para uma notificação, a partir do `data` enviado pelas Cloud
 * Functions (`functions/src/push.ts`). `data.url` é o caminho do link externo
 * (ex.: `/app/chat/abc`), traduzido para a rota interna por `resolveAppLink`.
 * Sem `url` (mensagens antigas), usa o tipo e os ids:
 * - `message` + `conversationId` → conversa
 * - `booking_request` + `bookingId` → pedido recebido (senhorio)
 * - `booking_decision` → as minhas reservas (estudante)
 */
export function notificationHref(data: Record<string, unknown> | undefined): string | undefined {
  if (!data) return undefined;
  const id = (key: string) => (typeof data[key] === 'string' ? (data[key] as string) : undefined);

  const url = id('url');
  if (url) return resolveAppLink(url)?.href ?? url;

  switch (data.type) {
    case 'message': {
      const conversationId = id('conversationId');
      return conversationId ? `/conversations/${conversationId}` : undefined;
    }
    case 'booking_request': {
      const bookingId = id('bookingId');
      return bookingId ? `/requests/${bookingId}` : undefined;
    }
    case 'booking_decision':
      return '/my-bookings';
    default:
      return undefined;
  }
}
