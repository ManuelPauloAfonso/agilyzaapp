import {
  type InfiniteData,
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useCallback, useEffect } from 'react';
import { yesNo } from '@/features/analytics/events';
import { tracked } from '@/features/analytics/track';

import { useAuthUser } from '@/features/auth/hooks';
import { favoriteKeys } from '@/features/favorites/queries';
import { useBlockedUserIds } from '@/features/safety/hooks';
import { isFinalError } from '@/lib/errors';
import { db } from '@/lib/firebase';
import { isUnknownEmpty } from '@/lib/firestore-read';
import {
  createRoom,
  type NewResident,
  type RoomPhotoInput,
  type searchRooms,
  subscribeRoom,
  subscribeSearchChanges,
  updateRoom,
} from './api';
import { type RoomFilters, roomKeys, roomQueries } from './queries';
import { type Room, type RoomForm, roomSchema } from './schemas';

const toRoom = (id: string, data: unknown): Room => roomSchema.parse({ id, ...(data as object) });

const EMPTY_BLOCKED = new Set<string>();

type SearchPages = InfiniteData<Awaited<ReturnType<typeof searchRooms>>>;

/** Tira das listas guardadas um quarto que já não se pode ver. */
function forgetRoom(queryClient: QueryClient, id: string) {
  queryClient.setQueriesData<SearchPages>({ queryKey: roomKeys.searches() }, (old) =>
    old?.pages.some((page) => page.rooms.some((room) => room.id === id))
      ? {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            rooms: page.rooms.filter((room) => room.id !== id),
          })),
        }
      : old,
  );
  void queryClient.invalidateQueries({ queryKey: [...favoriteKeys.all, 'list'] });
}

/**
 * Pesquisa de quartos disponíveis. Acompanha as mudanças (um quarto apagado ou em
 * pausa sai logo da lista) e volta a ler ao regressar ao ecrã.
 */
export function useRoomSearch(
  filters: RoomFilters = {},
  { enabled = true }: { enabled?: boolean } = {},
) {
  const queryClient = useQueryClient();
  const { data: blockedIds } = useBlockedUserIds();
  const blocked = blockedIds ?? EMPTY_BLOCKED;
  // Texto e não objeto: os filtros são criados a cada render.
  const filtersKey = JSON.stringify(filters);

  useEffect(() => {
    if (!enabled) return;
    const current = JSON.parse(filtersKey) as RoomFilters;
    return subscribeSearchChanges(current, (ids, first) => {
      if (first) {
        // Uma cópia guardada pode ser de antes de um quarto ser apagado.
        const cached = queryClient.getQueryData<SearchPages>(roomKeys.search(current))?.pages[0];
        if (!cached || cached.rooms.map((room) => room.id).join() === ids.join()) return;
      }
      void queryClient.invalidateQueries({ queryKey: roomKeys.search(current) });
      void queryClient.invalidateQueries({ queryKey: [...favoriteKeys.all, 'list'] });
    });
  }, [enabled, filtersKey, queryClient]);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      void queryClient.refetchQueries({
        queryKey: roomKeys.search(JSON.parse(filtersKey) as RoomFilters),
        type: 'active',
        stale: true,
      });
    }, [enabled, filtersKey, queryClient]),
  );

  return useInfiniteQuery({
    ...roomQueries.search(filters),
    enabled,
    select: (data) => ({
      pages: data.pages.map((page) => ({
        ...page,
        rooms: page.rooms.filter((room) => !blocked.has(room.ownerId)),
      })),
      pageParams: data.pageParams,
    }),
  });
}

/**
 * Um quarto. Quando o servidor diz que já não existe ou não se pode ver, `data`
 * fica vazio, mesmo havendo uma cópia guardada (senão continuava a parecer
 * disponível). `live` acompanha as mudanças; sem ela, um formulário em edição não
 * muda sozinho.
 */
export function useRoom(id: string | undefined, { live = false }: { live?: boolean } = {}) {
  const queryClient = useQueryClient();
  const query = useQuery({
    ...roomQueries.detail(id ?? ''),
    enabled: !!id,
  });
  const gone = isFinalError(query.error);

  useEffect(() => {
    if (!id || !live) return;
    return subscribeRoom(id, (room) => {
      const { queryKey } = roomQueries.detail(id);
      if (room) queryClient.setQueryData(queryKey, room);
      // Confirma com uma leitura, que traz o erro certo.
      else void queryClient.invalidateQueries({ queryKey });
    });
  }, [id, live, queryClient]);

  useEffect(() => {
    if (gone && id) forgetRoom(queryClient, id);
  }, [gone, id, queryClient]);

  return gone ? { ...query, data: undefined } : query;
}

/** Quartos do senhorio (ownerId == uid), em tempo real, mais recente primeiro. */
export function useMyRooms() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const uid = user?.uid;
  const options = roomQueries.mine(uid ?? '');

  useEffect(() => {
    if (!uid) return;
    const q = query(
      collection(db, 'rooms'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
    );
    const unsub = onSnapshot(q, (snap) => {
      if (isUnknownEmpty(snap)) return;
      queryClient.setQueryData(
        options.queryKey,
        snap.docs.map((d) => toRoom(d.id, d.data())),
      );
    });
    return unsub;
  }, [uid, options.queryKey, queryClient]);

  return useQuery({ ...options, enabled: !!uid });
}

/** Atualiza o estado de um quarto (available / paused / rented) + updatedAt. */
export function useUpdateRoomStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: tracked<{ status: string }>('room_status_changed', (v) => ({ status: v.status })),
    mutationFn: ({ roomId, status }: { roomId: string; status: Room['status'] }) =>
      updateDoc(doc(db, 'rooms', roomId), { status, updatedAt: serverTimestamp() }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: roomKeys.all }),
  });
}

export type PublishRoomInput = {
  roomId?: string;
  ownerId: string;
  owner: { name: string; photoURL: string | null; ownerType: Room['ownerType'] };
  form: RoomForm;
  photos: RoomPhotoInput[];
  /** Só num quarto novo. */
  residents: NewResident[];
};

/** Cria ou edita um quarto (as fotos já vêm enviadas do Cloudinary). */
export function usePublishRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: tracked<PublishRoomInput>('room_published', (v) => ({
      is_new: yesNo(!v.roomId),
      photos: v.photos.length,
      house_rooms: v.form.houseRooms ?? 0,
      residents: v.residents.length,
    })),
    mutationFn: ({ roomId, ownerId, owner, form, photos, residents }: PublishRoomInput) =>
      roomId
        ? updateRoom(roomId, { form, photos })
        : createRoom(ownerId, owner, { form, photos, residents }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: roomKeys.all }),
  });
}

/** Apaga um quarto do senhorio. */
export function useDeleteRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: tracked('room_deleted'),
    mutationFn: (roomId: string) => deleteDoc(doc(db, 'rooms', roomId)),
    onSuccess: (_data, roomId) => {
      forgetRoom(queryClient, roomId);
      return queryClient.invalidateQueries({ queryKey: roomKeys.all });
    },
  });
}
