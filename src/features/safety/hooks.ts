import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { forgetDevice } from '@/features/analytics/client';
import { tracked } from '@/features/analytics/track';
import { reauthenticateAndRevokeApple } from '@/features/auth/apple';
import { reauthenticateWithGoogle } from '@/features/auth/google-signin';
import { useAuthUser } from '@/features/auth/hooks';
import { t } from '@/i18n';
import {
  blockUser,
  createReport,
  deleteUserAccount,
  reauthenticateWithPassword,
  unblockUser,
} from './api';
import { blockedKeys, blockedQueries } from './queries';
import type { ReportInput } from './schemas';

/** Cria uma denúncia em reports/{id} em nome do utilizador autenticado. */
export function useReport() {
  const { user } = useAuthUser();
  return useMutation({
    meta: tracked('user_reported'),
    mutationFn: (input: ReportInput) => {
      if (!user) throw new Error(t('Sessão necessária'));
      return createReport(user.uid, input);
    },
  });
}

/** Lista de utilizadores bloqueados (para o Perfil). */
export function useBlockedUsers() {
  const { user } = useAuthUser();
  return useQuery({
    ...blockedQueries.list(user?.uid ?? ''),
    enabled: !!user,
  });
}

/** Set dos uids bloqueados (usado para esconder conversas e quartos). */
export function useBlockedUserIds() {
  const { user } = useAuthUser();
  return useQuery({
    ...blockedQueries.list(user?.uid ?? ''),
    enabled: !!user,
    select: (users) => new Set(users.map((u) => u.blockedUid)),
  });
}

export function useBlockUser() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  return useMutation({
    meta: tracked('user_blocked'),
    mutationFn: (other: { uid: string; name: string; photoURL: string | null }) => {
      if (!user) throw new Error(t('Sessão necessária'));
      return blockUser(user.uid, other);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: blockedKeys.all }),
  });
}

export function useUnblockUser() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  return useMutation({
    mutationFn: (otherUid: string) => {
      if (!user) throw new Error(t('Sessão necessária'));
      return unblockUser(user.uid, otherUid);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: blockedKeys.all }),
  });
}

export function useReauthenticatePassword() {
  return useMutation({ mutationFn: reauthenticateWithPassword });
}

export function useReauthenticateGoogle() {
  return useMutation({ mutationFn: reauthenticateWithGoogle });
}

/** Reautentica com a Apple e revoga o token (obrigatório antes de apagar). */
export function useReauthenticateApple() {
  return useMutation({ mutationFn: reauthenticateAndRevokeApple });
}

/** Apaga a conta (dados + Auth) e limpa a cache no fim. */
export function useDeleteAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: tracked('account_deleted'),
    mutationFn: deleteUserAccount,
    onSuccess: () => {
      forgetDevice();
      queryClient.clear();
    },
  });
}
