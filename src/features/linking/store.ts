import { create } from 'zustand';

import { useAuthStore } from '@/features/auth/store';

import { type AppLink, deepLinkStep } from './resolve';

type DeepLinkStore = {
  /** Último link `/app/...` que exige conta, à espera de saber se há sessão. */
  incoming: AppLink | null;
  setIncoming: (link: AppLink | null) => void;
};

/**
 * Ponte entre o `+native-intent` (corre fora do React, antes de se saber se há
 * sessão) e o `useDeepLinkAuth` no `_layout`, que decide abrir ou pedir login.
 */
export const useDeepLinkStore = create<DeepLinkStore>((set) => ({
  incoming: null,
  setIncoming: (incoming) => set({ incoming }),
}));

/**
 * Já se sabe se há sessão: se o link exige conta e não há, o destino passa a
 * ação pendente (o `AuthFlowHandler` abre-o depois do login). Com sessão, o
 * Router já abriu o ecrã e não há nada a fazer.
 */
export function settleIncomingLink(sessionComplete: boolean): void {
  const { incoming, setIncoming } = useDeepLinkStore.getState();
  if (!incoming) return;
  setIncoming(null);
  if (deepLinkStep(incoming, sessionComplete) === 'login') {
    useAuthStore.getState().setPendingAction({ pathname: incoming.href });
  }
}
