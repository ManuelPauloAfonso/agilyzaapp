import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
import { useEffect } from 'react';

import { useAuthUser } from '@/features/auth/hooks';
import { useBlockedUserIds } from '@/features/safety/hooks';
import { db } from '@/lib/firebase';
import { isUnknownEmpty } from '@/lib/firestore-read';
import { createRoom, type RoomPhotoInput, updateRoom } from './api';
import { type RoomFilters, roomKeys, roomQueries } from './queries';
import { type Room, type RoomForm, roomSchema } from './schemas';

const toRoom = (id: string, data: unknown): Room => roomSchema.parse({ id, ...(data as object) });

const EMPTY_BLOCKED = new Set<string>();

export function useRoomSearch(
  filters: RoomFilters = {},
  { enabled = true }: { enabled?: boolean } = {},
) {
  const { data: blockedIds } = useBlockedUserIds();
  const blocked = blockedIds ?? EMPTY_BLOCKED;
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

export function useRoom(id: string | undefined) {
  return useQuery({
    ...roomQueries.detail(id ?? ''),
    enabled: !!id,
  });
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
};

/** Cria ou edita um quarto (as fotos já vêm enviadas do Cloudinary). */
export function usePublishRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ roomId, ownerId, owner, form, photos }: PublishRoomInput) =>
      roomId ? updateRoom(roomId, { form, photos }) : createRoom(ownerId, owner, { form, photos }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: roomKeys.all }),
  });
}

/** Apaga um quarto do senhorio. */
export function useDeleteRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (roomId: string) => deleteDoc(doc(db, 'rooms', roomId)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: roomKeys.all }),
  });
}
