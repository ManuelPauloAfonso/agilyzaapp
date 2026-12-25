/**
 * O que a app mede, só com consentimento. Lista fechada de propósito: nunca
 * nomes, emails, ids, moradas nem texto escrito pelas pessoas (sem Firebase, para
 * os testes). Uma ação nova aqui tem de caber no que diz a Política de Privacidade.
 */
export const EVENTS = [
  'login',
  'sign_up',
  'profile_created',
  'profile_updated',
  'account_deleted',
  'user_reported',
  'user_blocked',
  'search_filtered',
  'favorite_changed',
  'room_interest',
  'landlord_interest',
  'conversation_started',
  'message_sent',
  'booking_requested',
  'booking_cancelled',
  'booking_declined',
  'visit_scheduled',
  'room_reserved',
  'room_published',
  'room_status_changed',
  'room_deleted',
  'room_photos',
  'roommate_profile_saved',
  'resident_saved',
  'resident_invited',
  'resident_removed',
  'residency_answered',
  /** Uma das ações acima falhou: `action` e `code`. */
  'action_failed',
] as const;
export type EventName = (typeof EVENTS)[number];
export type EventParams = Record<string, string | number>;

/** `true`/`false` como texto: o Google Analytics só aceita texto e números. */
export const yesNo = (value: boolean): string => (value ? 'yes' : 'no');

/**
 * Nome do ecrã a partir da rota, sem ids: `['room', '[id]']` → `room/id`. Os
 * valores (ids, pesquisas, códigos de email) nunca entram.
 */
export function screenName(segments: readonly string[]): string {
  const parts = segments
    .filter((part) => !/^\(.*\)$/.test(part) && part !== 'index')
    .map((part) => part.replace(/[[\].]/g, ''));
  return parts.join('/') || 'home';
}

/** Só o código do erro: a mensagem podia trazer dados da pessoa. */
export function errorCode(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && /^[\w/-]{1,60}$/.test(code) ? code : 'other';
}
