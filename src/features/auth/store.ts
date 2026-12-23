import { create } from 'zustand';

/**
 * Ação pendente a retomar depois do login/registo e do account-type.
 * É uma rota + parâmetros (ex.: `/booking/[roomId]` com `{ roomId }`).
 */
export type PendingAction = {
  pathname: string;
  params?: Record<string, string | number>;
};

type AuthStore = {
  pendingAction: PendingAction | null;
  setPendingAction: (action: PendingAction | null) => void;
  clearPendingAction: () => void;
  /** Registo com email a decorrer: a sessão já existe mas o perfil ainda não. */
  registering: boolean;
  setRegistering: (registering: boolean) => void;
  /** Último email de confirmação enviado (espera antes de reenviar). */
  verificationSent: { uid: string; at: number } | null;
  setVerificationSent: (sent: { uid: string; at: number }) => void;
};

/**
 * Estado global do "bloqueio por login": a ação pendente a retomar depois do
 * login/registo. Vivo em memória (não persiste).
 */
export const useAuthStore = create<AuthStore>((set) => ({
  pendingAction: null,
  setPendingAction: (pendingAction) => set({ pendingAction }),
  clearPendingAction: () => set({ pendingAction: null }),
  registering: false,
  setRegistering: (registering) => set({ registering }),
  verificationSent: null,
  setVerificationSent: (verificationSent) => set({ verificationSent }),
}));
