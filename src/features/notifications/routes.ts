/**
 * Ecrã a abrir para uma notificação, a partir do `data` enviado pelas Cloud
 * Functions (`functions/src/index.ts`):
 * - `message` + `conversationId` → conversa
 * - `booking_request` + `bookingId` → pedido recebido (senhorio)
 * - `booking_decision` → as minhas reservas (estudante)
 */
export function notificationHref(data: Record<string, unknown> | undefined): string | undefined {
  if (!data) return undefined;
  const id = (key: string) => (typeof data[key] === 'string' ? (data[key] as string) : undefined);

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
      return id('url');
  }
}
