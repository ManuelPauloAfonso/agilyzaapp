/**
 * Dados do widget "Agilyza" (sem dependências nativas, para os testes).
 */
import { getLanguage } from '@/i18n';

export type WidgetSummary = {
  role: 'landlord' | 'student' | 'guest';
  /** O widget corre à parte da app: recebe a língua com os dados. */
  lang: 'pt' | 'en';
  /** Senhorio: pedidos pendentes. Estudante: pedidos pendentes ou aceites. */
  pending: number;
  /** Conversas com mensagens por ler. */
  unread: number;
};

const guestSummary = (): WidgetSummary => ({
  role: 'guest',
  lang: getLanguage(),
  pending: 0,
  unread: 0,
});

type BookingLike = { status: string };

export function widgetSummary(input: {
  signedIn: boolean;
  accountType: 'student' | 'landlord' | null | undefined;
  receivedRequests: BookingLike[] | undefined;
  myBookings: BookingLike[] | undefined;
  unreadConversations: number;
}): WidgetSummary {
  if (!input.signedIn || !input.accountType) return guestSummary();
  if (input.accountType === 'landlord') {
    return {
      role: 'landlord',
      lang: getLanguage(),
      pending: (input.receivedRequests ?? []).filter((b) => b.status === 'pending').length,
      unread: input.unreadConversations,
    };
  }
  return {
    role: 'student',
    lang: getLanguage(),
    pending: (input.myBookings ?? []).filter(
      (b) => b.status === 'pending' || b.status === 'accepted',
    ).length,
    unread: input.unreadConversations,
  };
}

export const sameSummary = (a: WidgetSummary, b: WidgetSummary) =>
  a.role === b.role && a.pending === b.pending && a.unread === b.unread;
