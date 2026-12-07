import { Platform } from 'react-native';

/**
 * Tempo que um Modal nativo (diálogo, folha de baixo) demora a desaparecer.
 *
 * No iOS, navegar ou apresentar outro Modal enquanto um Modal ainda está a
 * desaparecer fecha a app (crash). Na web não há esse problema.
 */
export const MODAL_DISMISS_MS = Platform.OS === 'web' ? 0 : 400;

/** Executa `fn` depois de o Modal que acabou de fechar desaparecer. */
export function afterModalClose(fn: () => void): void {
  if (MODAL_DISMISS_MS === 0) {
    fn();
    return;
  }
  setTimeout(fn, MODAL_DISMISS_MS);
}

/** Versão `await` de `afterModalClose`. */
export function waitForModalClose(): Promise<void> {
  return new Promise((resolve) => afterModalClose(resolve));
}
