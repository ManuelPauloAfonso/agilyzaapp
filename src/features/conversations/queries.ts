import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { PERSIST_MAX_AGE } from '@/lib/query-client';
import {
  fetchConversation,
  fetchConversations,
  fetchMessagesPage,
  type MessagesCursor,
} from './api';

export const conversationKeys = {
  all: ['conversations'] as const,
  inbox: (uid: string) => [...conversationKeys.all, 'inbox', uid] as const,
  detail: (id: string) => [...conversationKeys.all, 'detail', id] as const,
  messages: (conversationId: string) =>
    [...conversationKeys.all, conversationId, 'messages'] as const,
};

export const conversationQueries = {
  inbox: (uid: string) =>
    queryOptions({
      queryKey: conversationKeys.inbox(uid),
      queryFn: () => fetchConversations(uid),
      staleTime: Infinity,
      gcTime: PERSIST_MAX_AGE,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: conversationKeys.detail(id),
      queryFn: () => fetchConversation(id),
      gcTime: PERSIST_MAX_AGE,
    }),
  messages: (conversationId: string) =>
    infiniteQueryOptions({
      queryKey: conversationKeys.messages(conversationId),
      queryFn: ({ pageParam }) => fetchMessagesPage(conversationId, pageParam),
      initialPageParam: null as MessagesCursor,
      getNextPageParam: (last) => last.nextCursor,
      staleTime: Infinity,
    }),
};
