import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { useAuthUser } from '@/features/auth/hooks';
import { conversationKeys } from '@/features/conversations/queries';
import type { Room } from '@/features/rooms/schemas';
import { useBlockedUserIds } from '@/features/safety/hooks';
import { useMyProfile } from '@/features/users/hooks';
import { t } from '@/i18n';

import {
  fetchCandidates,
  fetchMatches,
  fetchPreferences,
  fetchRoomsToMatch,
  inviteStudent,
  type MatchSide,
  savePreferences,
  setRoomInterest,
  subscribeMatches,
} from './api';
import type { Preferences } from './schemas';
import { type MatchScore, MIN_MATCH_SCORE, scoreMatch } from './score';

export const matchKeys = {
  all: ['match'] as const,
  preferences: (uid: string) => [...matchKeys.all, 'preferences', uid] as const,
  rooms: () => [...matchKeys.all, 'rooms'] as const,
  mine: (uid: string, side: MatchSide) => [...matchKeys.all, 'mine', uid, side] as const,
  candidates: (roomId: string) => [...matchKeys.all, 'candidates', roomId] as const,
};

/** Uid do estudante com sessão, ou `undefined` (visitante e senhorio). */
function useStudentUid(): string | undefined {
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  return user && profile?.accountType === 'student' ? user.uid : undefined;
}

/** O que o estudante procura; `null` se ainda não preencheu. */
export function usePreferences() {
  const uid = useStudentUid();
  return useQuery({
    queryKey: matchKeys.preferences(uid ?? ''),
    queryFn: () => fetchPreferences(uid ?? ''),
    enabled: !!uid,
    // "Ainda não preencheu" confirma-se sempre: a cache persistida pode ser anterior
    // a preencher (app fechada logo a seguir a guardar, ou outro telemóvel).
    staleTime: (query) => (query.state.data ? 10 * 60_000 : 0),
  });
}

export function useSavePreferences() {
  const queryClient = useQueryClient();
  const uid = useStudentUid();
  return useMutation({
    mutationFn: async (prefs: Preferences) => {
      if (!uid) throw new Error(t('Sessão necessária'));
      await savePreferences(uid, prefs);
      return prefs;
    },
    onSuccess: (prefs) => {
      if (uid) queryClient.setQueryData(matchKeys.preferences(uid), prefs);
    },
  });
}

/** Compatibilidade de um quarto com o que o estudante procura. */
export function useRoomScore(): (room: Room) => MatchScore | null {
  const { data: prefs } = usePreferences();
  return useMemo(() => (room: Room) => (prefs ? scoreMatch(prefs, room) : null), [prefs]);
}

export type RoomMatch = { room: Room; score: MatchScore };

/** Quartos compatíveis, do melhor para o pior. */
export function useCompatibleRooms({ enabled = true }: { enabled?: boolean } = {}) {
  const { data: prefs } = usePreferences();
  const { data: blocked } = useBlockedUserIds();
  const query = useQuery({
    queryKey: matchKeys.rooms(),
    queryFn: fetchRoomsToMatch,
    enabled: enabled && !!prefs,
    staleTime: 5 * 60_000,
  });
  const matches = useMemo<RoomMatch[]>(() => {
    if (!prefs) return [];
    return (query.data ?? [])
      .filter((room) => !blocked?.has(room.ownerId))
      .flatMap((room) => {
        const score = scoreMatch(prefs, room);
        return score && score.score >= MIN_MATCH_SCORE ? [{ room, score }] : [];
      })
      .sort((a, b) => b.score.score - a.score.score);
  }, [prefs, query.data, blocked]);
  return { ...query, matches };
}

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

/** Senhorio: estudantes compatíveis com um quarto (ainda sem interesse nem convite). */
export function useCandidates(roomId: string | undefined) {
  return useQuery({
    queryKey: matchKeys.candidates(roomId ?? ''),
    queryFn: () => fetchCandidates(roomId ?? ''),
    enabled: !!roomId,
  });
}

/** Atualiza as listas depois de um lado responder (a conversa pode ter sido criada). */
function useRefreshMatches() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: [...matchKeys.all, 'mine'] }),
      queryClient.invalidateQueries({ queryKey: [...matchKeys.all, 'candidates'] }),
      queryClient.invalidateQueries({ queryKey: conversationKeys.all }),
    ]);
}

export function useSetRoomInterest() {
  const refresh = useRefreshMatches();
  return useMutation({
    mutationFn: ({ roomId, interested }: { roomId: string; interested: boolean }) =>
      setRoomInterest(roomId, interested),
    onSuccess: refresh,
  });
}

export function useInviteStudent() {
  const refresh = useRefreshMatches();
  return useMutation({
    mutationFn: ({ roomId, studentId }: { roomId: string; studentId: string }) =>
      inviteStudent(roomId, studentId),
    onSuccess: refresh,
  });
}
