import { type Href, useRouter } from 'expo-router';
import { LogIn } from 'lucide-react-native';
import { useCallback } from 'react';

import { dialog } from '@/components/dialog';

import { useMyProfile } from '@/features/users/hooks';

import { useAuthUser } from './hooks';
import { type PendingAction, useAuthStore } from './store';

type RequireAuthOptions = {
  /** Motivo apresentado no diálogo (ex.: "Para pedir reserva precisa de uma conta"). */
  reason: string;
  /** Efeito a executar se já houver sessão e perfil completo (default: navegar para a ação). */
  onAuthorized?: () => void;
};

/**
 * Porteiro de ações que precisam de conta.
 *
 * - Com sessão e perfil completo → executa a ação (ou `onAuthorized`).
 * - Sem sessão (ou perfil incompleto) → guarda a ação pendente e mostra o
 *   diálogo "Inicia sessão para continuar" ("Entrar" / "Agora não"). Depois do
 *   login/registo e do account-type, a ação pendente é retomada
 *   automaticamente (ver `AuthFlowHandler`).
 */
export function useRequireAuth() {
  const router = useRouter();
  const { user } = useAuthUser();
  const { data: profile, isPending } = useMyProfile();
  const setPendingAction = useAuthStore((s) => s.setPendingAction);

  return useCallback(
    (action: PendingAction, { reason, onAuthorized }: RequireAuthOptions) => {
      const complete = !!user && !isPending && profile?.onboardingCompleted === true;

      if (complete) {
        if (onAuthorized) {
          onAuthorized();
        } else {
          router.push(action as Href);
        }
        return;
      }

      setPendingAction(action);
      void dialog
        .info({
          icon: LogIn,
          title: 'Inicia sessão para continuar',
          message: reason,
          primaryLabel: 'Entrar',
          secondaryLabel: 'Agora não',
        })
        .then((enter) => {
          if (enter) {
            router.push(user ? '/(auth)/account-type' : '/(auth)/login');
          } else {
            setPendingAction(null);
          }
        });
    },
    [user, isPending, profile, router, setPendingAction],
  );
}
