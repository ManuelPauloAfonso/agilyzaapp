import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { yesNo } from '@/features/analytics/events';
import { tracked } from '@/features/analytics/track';
import { useAuthUser } from '@/features/auth/hooks';
import { roomKeys } from '@/features/rooms/queries';
import { useMyProfile } from '@/features/users/hooks';
import { userKeys } from '@/features/users/queries';

import {
  addResident,
  answerResidency,
  compareRoommates,
  fetchResidencies,
  fetchResidentHabits,
  fetchRoommateProfile,
  type ResidencyFilter,
  type RoommateProfile,
  removeResident,
  saveManualResidents,
  saveRoommateProfile,
  searchStudents,
  subscribeResidencies,
} from './api';

const keys = {
  all: ['roommates'] as const,
  profile: (uid: string) => [...keys.all, 'profile', uid] as const,
  residencies: (filter: string) => [...keys.all, 'residencies', filter] as const,
  habits: (roomId: string) => [...keys.all, 'habits', roomId] as const,
  search: (roomId: string, name: string) => [...keys.all, 'search', roomId, name] as const,
  comparisons: () => [...keys.all, 'compare'] as const,
};

/** Perfil de colega de casa de quem tem a sessão iniciada (só estudantes). */
export function useMyRoommateProfile() {
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const uid = user?.uid ?? '';
  return useQuery({
    queryKey: keys.profile(uid),
    queryFn: () => fetchRoommateProfile(uid),
    enabled: !!uid && profile?.accountType === 'student',
    // O servidor também o completa (ao confirmar uma casa): nunca confiar na cópia.
    staleTime: 0,
  });
}

export function useSaveRoommateProfile() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const uid = user?.uid ?? '';
  return useMutation({
    meta: tracked<{ profile: RoommateProfile }>('roommate_profile_saved', (v) => ({
      answers: Object.keys(v.profile.answers).length,
    })),
    mutationFn: ({ profile, hobbies }: { profile: RoommateProfile; hobbies: string[] }) =>
      saveRoommateProfile(uid, profile, hobbies),
    onSuccess: (_data, { profile }) => {
      queryClient.setQueryData(keys.profile(uid), profile);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.comparisons() }),
        queryClient.invalidateQueries({ queryKey: userKeys.all }),
      ]);
    },
  });
}

function useResidencies(filter: ResidencyFilter | null) {
  const queryClient = useQueryClient();
  // Texto e não objeto: o filtro é criado a cada render.
  const filterKey = filter ? JSON.stringify(filter) : '';

  useEffect(() => {
    if (!filterKey) return;
    return subscribeResidencies(JSON.parse(filterKey) as ResidencyFilter, (residencies) =>
      queryClient.setQueryData(keys.residencies(filterKey), residencies),
    );
  }, [filterKey, queryClient]);

  return useQuery({
    queryKey: keys.residencies(filterKey),
    queryFn: () => fetchResidencies(JSON.parse(filterKey) as ResidencyFilter),
    enabled: !!filterKey,
  });
}

/** Senhorio: residentes com conta de um quarto, em tempo real. */
export function useRoomResidencies(roomId: string | undefined) {
  const { user } = useAuthUser();
  return useResidencies(user && roomId ? { landlordId: user.uid, roomId } : null);
}

/** Estudante: as casas onde vive ou onde o indicaram, em tempo real. */
export function useMyResidencies() {
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  return useResidencies(
    user && profile?.accountType === 'student' ? { studentId: user.uid } : null,
  );
}

/** Senhorio: hábitos dos residentes sem conta. */
export function useResidentHabits(roomId: string | undefined) {
  return useQuery({
    queryKey: keys.habits(roomId ?? ''),
    queryFn: () => fetchResidentHabits(roomId ?? ''),
    enabled: !!roomId,
    // Dados privados de outras pessoas: nem cópia no telemóvel, nem antiga.
    staleTime: 0,
    meta: { persist: false },
  });
}

export function useSearchStudents(roomId: string | undefined, name: string) {
  return useQuery({
    queryKey: keys.search(roomId ?? '', name),
    queryFn: () => searchStudents(roomId, name),
    enabled: name.length >= 3,
    // Nomes de outras pessoas: não ficam guardados no telemóvel.
    meta: { persist: false },
    gcTime: 60_000,
  });
}

function useRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: keys.all }),
      queryClient.invalidateQueries({ queryKey: roomKeys.all }),
    ]);
}

export function useAddResident() {
  return useMutation({
    meta: tracked('resident_invited'),
    mutationFn: addResident,
    onSuccess: useRefresh(),
  });
}

export function useAnswerResidency() {
  return useMutation({
    meta: tracked<{ accept: boolean }>('residency_answered', (v) => ({
      accepted: yesNo(v.accept),
    })),
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) => answerResidency(id, accept),
    onSuccess: useRefresh(),
  });
}

export function useRemoveResident() {
  return useMutation({
    meta: tracked('resident_removed'),
    mutationFn: removeResident,
    onSuccess: useRefresh(),
  });
}

export function useSaveManualResidents() {
  return useMutation({
    meta: tracked('resident_saved'),
    mutationFn: saveManualResidents,
    onSuccess: useRefresh(),
  });
}

/** Hábitos comparados no servidor. `residentKeys`: compara de novo quando a casa muda. */
export function useCompareRoommates(roomId: string, residentKeys: string, enabled: boolean) {
  return useQuery({
    queryKey: [...keys.comparisons(), roomId, residentKeys],
    queryFn: () => compareRoommates(roomId),
    enabled,
  });
}
