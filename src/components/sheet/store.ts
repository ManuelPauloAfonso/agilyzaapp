import { create } from 'zustand';

import { afterModalClose } from '@/lib/modal';

/**
 * Estado global da folha "inicia sessão" (uma de cada vez). Segue o espírito do
 * `dialog.*`: a promessa só resolve depois de a folha terminar de sair (e do
 * Modal nativo desaparecer), para evitar o crash do iOS ao navegar durante o
 * fecho.
 */
type LoginSheetStore = {
  reason: string | null;
  resolver: ((enter: boolean) => void) | null;
  show: (reason: string) => Promise<boolean>;
  /** Resolve a promessa (`enter` = carregou em "Entrar") e fecha a folha. */
  dismiss: (enter: boolean) => void;
};

export const useLoginSheetStore = create<LoginSheetStore>((set, get) => ({
  reason: null,
  resolver: null,
  show: (reason) =>
    new Promise<boolean>((resolve) => {
      set({ reason, resolver: resolve });
    }),
  dismiss: (enter) => {
    const { resolver } = get();
    set({ reason: null, resolver: null });
    if (resolver) afterModalClose(() => resolver(enter));
  },
}));

/** API imperativa, no espírito de `dialog.*`. */
export const loginSheet = {
  show: (reason: string) => useLoginSheetStore.getState().show(reason),
};
