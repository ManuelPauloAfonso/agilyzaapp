import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { dialog } from '@/components/dialog';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { yesNo } from '@/features/analytics/events';
import { tracked } from '@/features/analytics/track';
import { useAuthUser } from '@/features/auth/hooks';
import { useRequireAuth } from '@/features/auth/useRequireAuth';
import { t } from '@/i18n';
import { addFavorite, removeFavorite } from './api';
import { favoriteKeys, favoriteQueries } from './queries';

export function useFavoriteIds() {
  const { user } = useAuthUser();
  return useQuery({
    ...favoriteQueries.ids(user?.uid ?? ''),
    enabled: !!user,
  });
}

export function useFavoriteRooms() {
  const { user } = useAuthUser();
  return useQuery({
    ...favoriteQueries.list(user?.uid ?? ''),
    enabled: !!user,
  });
}

export function useIsFavorite(roomId: string) {
  const { user } = useAuthUser();
  return useQuery({
    ...favoriteQueries.ids(user?.uid ?? ''),
    enabled: !!user,
    select: (ids) => ids.has(roomId),
  });
}

/** Feedback háptico leve; sem efeito na web. */
function lightHaptic() {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/**
 * Guarda/remove um quarto com update otimista no cache dos ids (rollback em erro
 * e invalidação no fim), além de um feedback háptico leve.
 */
export function useToggleFavorite() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const uid = user?.uid;

  return useMutation({
    meta: tracked<{ add: boolean }>('favorite_changed', (v) => ({ added: yesNo(v.add) })),
    mutationFn: ({ roomId, add }: { roomId: string; add: boolean }) => {
      if (!uid) throw new Error(t('Sessão necessária'));
      return add ? addFavorite(uid, roomId) : removeFavorite(uid, roomId);
    },
    onMutate: async ({ roomId, add }) => {
      if (!uid) return;
      const key = favoriteKeys.ids(uid);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Set<string>>(key);
      queryClient.setQueryData<Set<string>>(key, (old) => {
        const next = new Set(old);
        if (add) next.add(roomId);
        else next.delete(roomId);
        return next;
      });
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (!uid) return;
      queryClient.setQueryData(favoriteKeys.ids(uid), ctx?.previous);
    },
    onSettled: () => {
      if (!uid) return;
      queryClient.invalidateQueries({ queryKey: favoriteKeys.ids(uid) });
      queryClient.invalidateQueries({ queryKey: favoriteKeys.list(uid) });
    },
    onSuccess: () => lightHaptic(),
  });
}

/**
 * Guardar/remover qualquer quarto com `requireAuth` (visitantes) e toast curto
 * de confirmação. Uma só instância serve uma lista inteira: chama-se com o id
 * e o estado atual (`toggleSave(room.id, saved)`).
 */
export function useToggleSave() {
  const toast = useFeedbackToast();
  const requireAuth = useRequireAuth();
  const toggleFavorite = useToggleFavorite();

  const save = (roomId: string, add: boolean) => {
    toggleFavorite.mutate(
      { roomId, add },
      {
        onSuccess: () => {
          toast.success(add ? t('Guardado') : t('Removido dos guardados'));
        },
        onError: (error) =>
          void dialog.fromError(error, {
            title: add ? t('Não foi possível guardar') : t('Não foi possível remover'),
            onRetry: () => save(roomId, add),
          }),
      },
    );
  };

  return (roomId: string, saved: boolean) =>
    requireAuth(
      { pathname: '/room/[id]', params: { id: roomId } },
      {
        reason: t('Para guardares quartos, precisas de ter conta.'),
        onAuthorized: () => save(roomId, !saved),
      },
    );
}

/** Estado `saved` e ação `toggle` de um só quarto (detalhe, cartões soltos). */
export function useSaveRoom(roomId: string) {
  const { data: saved = false } = useIsFavorite(roomId);
  const toggleSave = useToggleSave();
  return { saved, toggle: () => toggleSave(roomId, saved) };
}
