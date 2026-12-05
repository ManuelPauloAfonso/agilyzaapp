import { queryOptions } from '@tanstack/react-query';
import { PERSIST_MAX_AGE } from '@/lib/query-client';
import { fetchBlockedUsers } from './api';

export const blockedKeys = {
  all: ['blocked'] as const,
  list: (uid: string) => [...blockedKeys.all, 'list', uid] as const,
};

export const blockedQueries = {
  list: (uid: string) =>
    queryOptions({
      queryKey: blockedKeys.list(uid),
      queryFn: () => fetchBlockedUsers(uid),
      staleTime: Infinity,
      gcTime: PERSIST_MAX_AGE,
    }),
};
