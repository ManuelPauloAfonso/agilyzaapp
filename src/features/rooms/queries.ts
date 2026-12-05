import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { PERSIST_MAX_AGE } from '@/lib/query-client';
import type { RoomCursor } from './api';
import { fetchMyRooms, fetchRoom, searchRooms } from './api';
import type { SearchFilters } from './search/schemas';

/**
 * Filtros da pesquisa. A chave da query inclui todos os filtros; o Firestore
 * só usa `city` e `sort` (o resto é aplicado no cliente).
 */
export type RoomFilters = SearchFilters;

export const roomKeys = {
  all: ['rooms'] as const,
  searches: () => [...roomKeys.all, 'search'] as const,
  search: (filters: RoomFilters) => [...roomKeys.searches(), filters] as const,
  details: () => [...roomKeys.all, 'detail'] as const,
  detail: (id: string) => [...roomKeys.details(), id] as const,
  mine: (ownerId: string) => [...roomKeys.all, 'mine', ownerId] as const,
};

export const roomQueries = {
  search: (filters: RoomFilters) =>
    infiniteQueryOptions({
      queryKey: roomKeys.search(filters),
      queryFn: ({ pageParam }) => searchRooms(filters, pageParam),
      initialPageParam: null as RoomCursor,
      getNextPageParam: (last) => last.nextCursor,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: roomKeys.detail(id),
      queryFn: () => fetchRoom(id),
      staleTime: 2 * 60_000,
    }),
  mine: (ownerId: string) =>
    queryOptions({
      queryKey: roomKeys.mine(ownerId),
      queryFn: () => fetchMyRooms(ownerId),
      gcTime: PERSIST_MAX_AGE,
    }),
};
