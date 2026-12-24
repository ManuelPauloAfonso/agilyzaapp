import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { onSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { useAuthUser } from '@/features/auth/hooks';
import { t } from '@/i18n';
import { isUnknownEmpty } from '@/lib/firestore-read';

import type { InboxNotification } from './inbox';
import { toInboxNotification } from './inbox';
import {
  fetchInbox,
  inboxQuery,
  markAllNotificationsRead,
  markNotificationRead,
  unreadQuery,
} from './inbox-api';

const inboxKey = (uid: string) => ['notifications', 'inbox', uid] as const;

/** Notificações do utilizador, em tempo real (mais recentes primeiro). */
export function useInbox() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      inboxQuery(uid),
      (snap) => {
        if (isUnknownEmpty(snap)) return;
        queryClient.setQueryData<InboxNotification[]>(
          inboxKey(uid),
          snap.docs.map((d) => toInboxNotification(d.id, d.data())),
        );
      },
      // O erro chega ao ecrã pelo queryFn (estado "Tentar de novo").
      (error) => {
        if (__DEV__) console.warn('[notifications] onSnapshot', error);
      },
    );
  }, [uid, queryClient]);

  return useQuery({
    queryKey: inboxKey(uid ?? ''),
    queryFn: () => fetchInbox(uid ?? ''),
    enabled: !!uid,
  });
}

/** Número de notificações por ler (para o sino da Home), em tempo real. */
export function useUnreadNotificationsCount(): number {
  const { user } = useAuthUser();
  const uid = user?.uid;
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!uid) {
      setCount(0);
      return;
    }
    return onSnapshot(
      unreadQuery(uid),
      (snap) => setCount(snap.size),
      () => setCount(0),
    );
  }, [uid]);

  return count;
}

/** Marca uma como lida; atualiza já a lista para o toque parecer imediato. */
export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const uid = user?.uid;
  return useMutation({
    mutationFn: (id: string) => {
      if (!uid) throw new Error(t('Sessão necessária'));
      return markNotificationRead(uid, id);
    },
    onMutate: (id) => {
      if (!uid) return;
      queryClient.setQueryData<InboxNotification[]>(inboxKey(uid), (list) =>
        list?.map((n) => (n.id === id ? { ...n, read: true } : n)),
      );
    },
  });
}

export function useMarkAllNotificationsRead() {
  const { user } = useAuthUser();
  const uid = user?.uid;
  return useMutation({
    mutationFn: () => {
      if (!uid) throw new Error(t('Sessão necessária'));
      return markAllNotificationsRead(uid);
    },
  });
}
