/**
 * Dados do widget "Agilyza" (sem dependências nativas, para os testes).
 */
export type WidgetSummary = {
  role: 'landlord' | 'student' | 'guest';
  /** Senhorio: pedidos pendentes. Estudante: pedidos pendentes ou aceites. */
  pending: number;
  /** Conversas com mensagens por ler. */
  unread: number;
};

export const GUEST_SUMMARY: WidgetSummary = { role: 'guest', pending: 0, unread: 0 };

type BookingLike = { status: string };

export function widgetSummary(input: {
  signedIn: boolean;
  accountType: 'student' | 'landlord' | null | undefined;
  receivedRequests: BookingLike[] | undefined;
  myBookings: BookingLike[] | undefined;
  unreadConversations: number;
}): WidgetSummary {
  if (!input.signedIn || !input.accountType) return GUEST_SUMMARY;
  if (input.accountType === 'landlord') {
    return {
      role: 'landlord',
      pending: (input.receivedRequests ?? []).filter((b) => b.status === 'pending').length,
      unread: input.unreadConversations,
    };
  }
  return {
    role: 'student',
    pending: (input.myBookings ?? []).filter(
      (b) => b.status === 'pending' || b.status === 'accepted',
    ).length,
    unread: input.unreadConversations,
  };
}

export const sameSummary = (a: WidgetSummary, b: WidgetSummary) =>
  a.role === b.role && a.pending === b.pending && a.unread === b.unread;
