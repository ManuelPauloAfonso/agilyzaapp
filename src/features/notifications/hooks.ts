import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthUser } from '@/features/auth/hooks';
import { t } from '@/i18n';
import { fetchNotificationPrefs, saveNotificationPrefs } from './api';
import { DEFAULT_NOTIFICATION_PREFS, type NotificationPrefs } from './schemas';

const prefsKey = (uid: string) => ['notifications', 'prefs', uid] as const;

/** Lê e atualiza as preferências de notificação do utilizador atual. */
export function useNotificationPrefs() {
  const { user } = useAuthUser();
  const uid = user?.uid;
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: prefsKey(uid ?? ''),
    queryFn: () => fetchNotificationPrefs(uid ?? ''),
    enabled: !!uid,
  });

  const mutation = useMutation({
    mutationFn: (prefs: NotificationPrefs) => {
      if (!uid) throw new Error(t('Sessão necessária'));
      return saveNotificationPrefs(uid, prefs);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return {
    prefs: query.data ?? DEFAULT_NOTIFICATION_PREFS,
    isPending: query.isPending,
    setPrefs: mutation.mutate,
    isSaving: mutation.isPending,
  };
}
