import { onlineManager } from '@tanstack/react-query';

export const OFFLINE_MESSAGE = 'Sem ligação à internet. Tente de novo quando estiver online.';
/** Texto do diálogo "Sem ligação" (escritas offline). */
export const OFFLINE_DIALOG_MESSAGE = 'Sem ligação. Tenta de novo quando tiveres internet.';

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
    super('Operação cancelada.');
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

export function isCancelledError(error: unknown): boolean {
  return error instanceof CancelledError;
}

/** Traduz erros do Firebase/rede para pt-PT; mantém as nossas mensagens. */
export function friendlyError(
  error: unknown,
  fallback = 'Ocorreu um erro. Tente de novo.',
): string {
  if (error instanceof OfflineError) return error.message;
  const e = error as { code?: string; message?: string } | null;
  const code = e?.code ?? '';

  if (NETWORK_CODES.has(code)) return OFFLINE_MESSAGE;

  switch (code) {
    case 'permission-denied':
      return 'Não tem permissão para fazer esta ação.';
    case 'not-found':
      return 'Este conteúdo já não existe.';
    case 'failed-precondition':
    case 'aborted':
      return 'Não foi possível concluir. Tente de novo.';
    case 'resource-exhausted':
      return 'Demasiados pedidos. Tente de novo mais tarde.';
    default:
      break;
  }

  // Erros lançados pela app (sem `code`) já vêm em pt-PT.
  if (!code && e?.message) return e.message;
  return fallback;
}
