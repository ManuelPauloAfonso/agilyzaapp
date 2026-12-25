import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { yesNo } from '@/features/analytics/events';
import { tracked } from '@/features/analytics/track';
import { useAuthUser } from '@/features/auth/hooks';
import { conversationKeys } from '@/features/conversations/queries';
import { useMyProfile } from '@/features/users/hooks';

import {
  fetchMatches,
  inviteStudent,
  type MatchSide,
  setRoomInterest,
  subscribeMatches,
} from './api';

export const matchKeys = {
  all: ['match'] as const,
  mine: (uid: string, side: MatchSide) => [...matchKeys.all, 'mine', uid, side] as const,
};

/** Interesses, convites e matches do utilizador, em tempo real. */
export function useMyMatches() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const uid = profile ? user?.uid : undefined;
  const side: MatchSide = profile?.accountType === 'landlord' ? 'landlord' : 'student';

  useEffect(() => {
    if (!uid) return;
    return subscribeMatches(
      uid,
      side,
      (matches) => queryClient.setQueryData(matchKeys.mine(uid, side), matches),
      // O erro chega ao ecrã pelo queryFn (estado "Tentar de novo").
      (error) => {
        if (__DEV__) console.warn('[match] onSnapshot', error);
      },
    );
  }, [uid, side, queryClient]);

  return useQuery({
    queryKey: matchKeys.mine(uid ?? '', side),
    queryFn: () => fetchMatches(uid ?? '', side),
    enabled: !!uid,
  });
}

/** Atualiza as listas depois de um lado responder (a conversa pode ter sido criada). */
function useRefreshMatches() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: [...matchKeys.all, 'mine'] }),
      queryClient.invalidateQueries({ queryKey: conversationKeys.all }),
    ]);
}

export function useSetRoomInterest() {
  const refresh = useRefreshMatches();
  return useMutation({
    meta: tracked<{ interested: boolean }>('room_interest', (v) => ({
      interested: yesNo(v.interested),
    })),
    mutationFn: ({ roomId, interested }: { roomId: string; interested: boolean }) =>
      setRoomInterest(roomId, interested),
    onSuccess: refresh,
  });
}

export function useInviteStudent() {
  const refresh = useRefreshMatches();
  return useMutation({
    meta: tracked('landlord_interest'),
    mutationFn: ({ roomId, studentId }: { roomId: string; studentId: string }) =>
      inviteStudent(roomId, studentId),
    onSuccess: refresh,
  });
}
