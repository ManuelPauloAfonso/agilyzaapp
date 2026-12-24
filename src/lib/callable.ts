import { httpsCallable } from 'firebase/functions';
import { t } from '@/i18n';
import { functions } from './firebase';

const TIMEOUT_MS = 20_000;

/** Recusas esperadas: trazem uma mensagem para mostrar. */
const EXPECTED = new Set([
  'functions/failed-precondition',
  'functions/permission-denied',
  'functions/not-found',
  'functions/resource-exhausted',
  'functions/unauthenticated',
]);

/**
 * Chama uma Cloud Function. As recusas esperadas trazem a mensagem em português,
 * traduzida aqui; falhas de rede ou do servidor ficam com um texto genérico.
 */
export async function callFunction(name: string, data: object): Promise<unknown> {
  try {
    return (await httpsCallable(functions, name, { timeout: TIMEOUT_MS })(data)).data;
  } catch (error) {
    const { code = '', message } = error as { code?: string; message?: string };
    if (!EXPECTED.has(code) || !message) throw new Error(t('Ocorreu um erro. Tente de novo.'));
    throw Object.assign(new Error(t(message)), { final: true });
  }
}
