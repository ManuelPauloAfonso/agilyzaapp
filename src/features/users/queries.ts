import { queryOptions } from '@tanstack/react-query';
import { PERSIST_MAX_AGE } from '@/lib/query-client';
import { fetchUserProfile } from './api';

export const userKeys = {
  all: ['users'] as const,
  detail: (uid: string) => [...userKeys.all, uid] as const,
};

export const userQueries = {
  detail: (uid: string) =>
    queryOptions({
      queryKey: userKeys.detail(uid),
      queryFn: () => fetchUserProfile(uid),
      staleTime: Infinity,
      gcTime: PERSIST_MAX_AGE,
    }),
};
