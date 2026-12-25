import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect } from 'react';
import { tracked } from '@/features/analytics/track';
import { useAuthUser } from '@/features/auth/hooks';
import { photoSource } from '@/features/rooms/format';
import type { Room } from '@/features/rooms/schemas';
import { useBlockedUserIds } from '@/features/safety/hooks';
import { useMyProfile } from '@/features/users/hooks';
import { t } from '@/i18n';
import {
  type ConversationSeed,
  ensureConversation,
  type MessagesPage,
  markAsRead,
  sendMessage,
  subscribeConversation,
  subscribeConversations,
  subscribeLatestMessages,
  writeSystemMessage,
} from './api';
import { conversationKeys, conversationQueries } from './queries';
import { otherParticipant } from './schemas';

const EMPTY_BLOCKED = new Set<string>();

export function useConversations() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const uid = user?.uid;
  const { data: blockedIds } = useBlockedUserIds();
  const blocked = blockedIds ?? EMPTY_BLOCKED;

  // Tempo real: substitui a cache sempre que o Firestore emite um snapshot.
  useEffect(() => {
    if (!uid) return;
    const key = conversationKeys.inbox(uid);
    return subscribeConversations(uid, (conversations) => {
      queryClient.setQueryData(key, conversations);
    });
  }, [uid, queryClient]);

  return useQuery({
    ...conversationQueries.inbox(uid ?? ''),
    enabled: !!uid,
    select: (conversations) =>
      blocked.size === 0
        ? conversations
        : conversations.filter((c) => {
            const other = otherParticipant(c, uid ?? '');
            return !other || !blocked.has(other.uid);
          }),
  });
}

/** A conversa em tempo real, para os recibos de leitura. */
export function useConversation(id: string | undefined) {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const uid = user?.uid;

  useEffect(() => {
    if (!uid || !id) return;
    return subscribeConversation(
      id,
      (conversation) => queryClient.setQueryData(conversationKeys.detail(id), conversation),
      // Sem tempo real a conversa continua a abrir com o que o queryFn leu.
      (error) => {
        if (__DEV__) console.warn('[conversation] onSnapshot', error);
      },
    );
  }, [id, uid, queryClient]);

  return useQuery({
    ...conversationQueries.detail(id ?? ''),
    enabled: !!id,
  });
}

export function useMessages(conversationId: string | undefined) {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const uid = user?.uid;

  // Tempo real: mantém a primeira página (as últimas 50) sempre atualizada.
  useEffect(() => {
    if (!uid || !conversationId) return;
    const key = conversationKeys.messages(conversationId);
    return subscribeLatestMessages(conversationId, (messages) => {
      queryClient.setQueryData<InfiniteData<MessagesPage>>(key, (old) => {
        const pages = old?.pages ?? [];
        return {
          pages: [{ messages, nextCursor: pages[0]?.nextCursor ?? null }, ...pages.slice(1)],
          pageParams: old?.pageParams ?? [null],
        };
      });
    });
  }, [conversationId, uid, queryClient]);

  return useInfiniteQuery({
    ...conversationQueries.messages(conversationId ?? ''),
    enabled: !!uid && !!conversationId,
  });
}

export function useStartConversation() {
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  return useMutation({
    meta: tracked('conversation_started'),
    mutationFn: (room: Room) => {
      if (!user) throw new Error(t('Sessão necessária'));
      return ensureConversation({
        roomId: room.id,
        room: {
          title: room.title,
          area: room.area,
          pricePerMonth: room.pricePerMonth,
          photo: photoSource(room.photos[0], 'thumb') ?? '',
        },
        owner: { uid: room.ownerId, name: room.ownerName, photoURL: room.ownerPhotoURL ?? null },
        tenant: {
          uid: user.uid,
          name: profile?.name ?? user.displayName ?? 'Estudante',
          photoURL: profile?.photoURL ?? user.photoURL ?? null,
        },
      });
    },
  });
}

export function useSendMessage(conversationId: string) {
  const { user } = useAuthUser();
  return useMutation({
    meta: tracked('message_sent'),
    mutationFn: ({ id, text }: { id: string; text: string }) => {
      if (!user) throw new Error(t('Sessão necessária'));
      return sendMessage(conversationId, user.uid, text, id);
    },
  });
}

export function useMarkAsRead(conversationId: string) {
  const { user } = useAuthUser();
  return useMutation({
    mutationFn: () => {
      if (!user) throw new Error(t('Sessão necessária'));
      return markAsRead(conversationId, user.uid);
    },
  });
}

/** Senhorio escreve uma mensagem de sistema (fluxo do pedido de reserva). */
export function useWriteSystemMessage() {
  return useMutation({
    mutationFn: (args: { seed: ConversationSeed; text: string }) =>
      writeSystemMessage(args.seed, args.text),
  });
}
