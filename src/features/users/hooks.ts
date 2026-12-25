import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { updateProfile } from 'firebase/auth';
import { tracked } from '@/features/analytics/track';
import { useAuthUser } from '@/features/auth/hooks';
import { t } from '@/i18n';
import { auth } from '@/lib/firebase';
import {
  fetchPublicProfile,
  profileIdentity,
  propagateProfileIdentity,
  saveUserProfile,
} from './api';
import { userKeys, userQueries } from './queries';
import type { UserProfile, UserProfileInput } from './schemas';

/** Lê o perfil do utilizador autenticado (users/{uid}); null se não existir. */
export function useMyProfile() {
  const { user } = useAuthUser();
  const uid = user?.uid;
  return useQuery({
    ...userQueries.detail(uid ?? ''),
    enabled: !!uid,
  });
}

/** Perfil atual de outra pessoa (estudante de uma proposta, ou da conversa). */
export function useUserProfile(uid: string | undefined) {
  return useQuery({
    queryKey: [...userKeys.all, 'public', uid],
    queryFn: () => fetchPublicProfile(uid ?? ''),
    enabled: !!uid,
    staleTime: 10 * 60_000,
  });
}

/** Cria/atualiza o perfil em users/{uid} com setDoc (upsert). */
export function useSaveProfile() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const uid = user?.uid;
  return useMutation({
    meta: tracked<UserProfileInput>('profile_created', (v) => ({ account_type: v.accountType })),
    mutationFn: async (input: UserProfileInput) => {
      if (!uid) throw new Error(t('Não autenticado'));
      return saveUserProfile(uid, input);
    },
    onSuccess: () => {
      return queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

/**
 * Atualiza o perfil em users/{uid} (e propaga nome/foto para conversas,
 * pedidos e quartos). Atualização otimista da cache com rollback em caso de erro.
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const uid = user?.uid;
  return useMutation({
    meta: tracked('profile_updated'),
    mutationFn: async (input: UserProfileInput) => {
      if (!uid) throw new Error(t('Não autenticado'));
      await saveUserProfile(uid, input);

      // Mantém o displayName/photoURL do Firebase Auth em sincronia (usados
      // como fallback nalgumas telas).
      const identity = profileIdentity(input);
      if (auth.currentUser) {
        try {
          await updateProfile(auth.currentUser, {
            displayName: input.name,
            photoURL: identity.photoURL,
          });
        } catch {
          // não crítico: o perfil em users/{uid} já está correto
        }
      }

      // Cópias desnormalizadas (chat, pedidos, quartos). Se falhar, o perfil
      // já está guardado; as cópias atualizam na próxima interação.
      try {
        await propagateProfileIdentity(uid, input);
      } catch {
        // ignora
      }

      return input;
    },
    onMutate: async (input) => {
      if (!uid) return { previous: undefined };
      await queryClient.cancelQueries({ queryKey: userKeys.detail(uid) });
      const previous = queryClient.getQueryData<UserProfile>(userKeys.detail(uid));
      queryClient.setQueryData<UserProfile>(userKeys.detail(uid), (old) => {
        if (!old) return old;
        return { ...old, ...input } as UserProfile;
      });
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (!uid || !context?.previous) return;
      queryClient.setQueryData(userKeys.detail(uid), context.previous);
    },
    onSettled: () => {
      if (uid) queryClient.invalidateQueries({ queryKey: userKeys.detail(uid) });
    },
  });
}
