import { queryOptions } from '@tanstack/react-query';
import { PERSIST_MAX_AGE } from '@/lib/query-client';
import { fetchFavoriteIds, fetchFavoriteRooms } from './api';

export const favoriteKeys = {
  all: ['favorites'] as const,
  ids: (uid: string) => [...favoriteKeys.all, 'ids', uid] as const,
  list: (uid: string) => [...favoriteKeys.all, 'list', uid] as const,
};

export const favoriteQueries = {
  /** Set de ids guardados (usado com `select` para saber se um quarto está guardado). */
  ids: (uid: string) =>
    queryOptions({
      queryKey: favoriteKeys.ids(uid),
      queryFn: () => fetchFavoriteIds(uid),
      staleTime: Infinity,
      gcTime: PERSIST_MAX_AGE,
    }),
  /** Lista de guardados, ordenada por createdAt desc. */
  list: (uid: string) =>
    queryOptions({
      queryKey: favoriteKeys.list(uid),
      queryFn: () => fetchFavoriteRooms(uid),
      staleTime: 30_000,
      gcTime: PERSIST_MAX_AGE,
    }),
};
