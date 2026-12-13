import { create } from 'zustand';

import { afterModalClose } from '@/lib/modal';

/**
 * Estado global da folha "inicia sessão" (uma de cada vez). Segue o espírito do
 * `dialog.*`: a promessa só resolve depois de a folha terminar de sair (e do
 * Modal nativo desaparecer), para evitar o crash do iOS ao navegar durante o
 * fecho.
 */
/** Resultado da folha: entrar (login), criar conta (registo) ou dispensar. */
export type LoginSheetResult = 'enter' | 'register' | 'dismiss';

type LoginSheetStore = {
  reason: string | null;
  resolver: ((result: LoginSheetResult) => void) | null;
  show: (reason: string) => Promise<LoginSheetResult>;
  /** Resolve a promessa com a ação escolhida e fecha a folha. */
  dismiss: (result: LoginSheetResult) => void;
};

export const useLoginSheetStore = create<LoginSheetStore>((set, get) => ({
  reason: null,
  resolver: null,
  show: (reason) =>
    new Promise<LoginSheetResult>((resolve) => {
      set({ reason, resolver: resolve });
    }),
  dismiss: (result) => {
    const { resolver } = get();
    set({ reason: null, resolver: null });
    if (resolver) afterModalClose(() => resolver(result));
  },
}));

/** API imperativa, no espírito de `dialog.*`. */
export const loginSheet = {
  show: (reason: string) => useLoginSheetStore.getState().show(reason),
};
