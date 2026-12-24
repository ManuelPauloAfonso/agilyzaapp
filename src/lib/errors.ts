import { onlineManager } from '@tanstack/react-query';
import { t } from '@/i18n';

export const OFFLINE_MESSAGE = t('Sem ligação à internet. Tente de novo quando estiver online.');
/** Texto do diálogo "Sem ligação" (escritas offline). */
export const OFFLINE_DIALOG_MESSAGE = t('Verifique a sua internet e tente de novo.');

/** Erro lançado antes de qualquer escrita quando o dispositivo está offline. */
export class OfflineError extends Error {
  constructor() {
    super(OFFLINE_MESSAGE);
    this.name = 'OfflineError';
  }
}

/** O utilizador cancelou a operação (ex.: envio de fotos). Não mostra erro. */
export class CancelledError extends Error {
  constructor() {
    super(t('Operação cancelada.'));
    this.name = 'CancelledError';
  }
}

const NETWORK_CODES = new Set(['unavailable', 'deadline-exceeded', 'auth/network-request-failed']);

/**
 * O Firestore guarda as escritas offline numa fila e a promessa só resolve
 * quando o servidor confirma (o botão ficaria a carregar para sempre). Por isso
 * as mutações falham logo com uma mensagem amigável.
 */
export function assertOnline(): void {
  if (!onlineManager.isOnline()) throw new OfflineError();
}

/** Erro de falta de rede (offline, Firestore "unavailable", falha de fetch/XHR). */
export function isOfflineError(error: unknown): boolean {
  if (error instanceof OfflineError) return true;
  const code = (error as { code?: string } | null)?.code ?? '';
  if (NETWORK_CODES.has(code)) return true;
  return !onlineManager.isOnline();
}

const FINAL_CODES = new Set(['permission-denied', 'not-found']);

/**
 * Erro que não muda com nova tentativa: sem permissão, inexistente, ou recusado
 * pelo servidor (`final`). Só estes tiram os skeletons do ecrã.
 */
export function isFinalError(error: unknown): boolean {
  const e = error as { code?: string; final?: boolean } | null;
  return e?.final === true || FINAL_CODES.has(e?.code ?? '');
}

export function isCancelledError(error: unknown): boolean {
  return error instanceof CancelledError;
}

/** Traduz erros do Firebase/rede para pt-PT; mantém as nossas mensagens. */
export function friendlyError(
  error: unknown,
  fallback = t('Ocorreu um erro. Tente de novo.'),
): string {
  if (error instanceof OfflineError) return error.message;
  const e = error as { code?: string; message?: string } | null;
  const code = e?.code ?? '';

  if (NETWORK_CODES.has(code)) return OFFLINE_MESSAGE;

  switch (code) {
    case 'permission-denied':
      return t('Não tem permissão para fazer esta ação.');
    case 'not-found':
      return t('Este conteúdo já não existe.');
    case 'failed-precondition':
    case 'aborted':
      return t('Não foi possível concluir. Tente de novo.');
    case 'resource-exhausted':
      return t('Demasiados pedidos. Tente de novo mais tarde.');
    default:
      break;
  }

  // Erros lançados pela app (sem `code`) já vêm em pt-PT.
  if (!code && e?.message) return e.message;
  return fallback;
}
