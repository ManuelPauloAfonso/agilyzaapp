import { useAuthUser } from '@/features/auth/hooks';
import { useRoom } from '@/features/rooms/hooks';
import { usePublishDraftStore } from '@/features/rooms/publish/store';
import { newResidentKey, type Resident } from '@/features/rooms/residents';

import type { FoundStudent, Residency } from './api';
import {
  useAddResident,
  useRemoveResident,
  useResidentHabits,
  useRoomResidencies,
  useSaveManualResidents,
} from './hooks';
import type { Answers } from './questions';

/** Em vez do id, nas rotas de residentes, enquanto o quarto não está publicado. */
export const NEW_ROOM = 'new';

/** Estudante escolhido antes de publicar: o pedido só segue com o anúncio. */
const toInvite = (student: FoundStudent): Residency => ({
  id: student.id,
  roomId: NEW_ROOM,
  roomTitle: '',
  landlordName: '',
  studentId: student.id,
  studentName: student.name,
  status: 'pending',
  suggestion: null,
  profile: null,
});

/**
 * Quem vive na casa, para o senhorio. Num quarto publicado grava logo no servidor;
 * num quarto novo (`NEW_ROOM`) fica no rascunho até publicar.
 */
export function useHouse(roomId: string) {
  const isNew = roomId === NEW_ROOM;
  const id = isNew ? undefined : roomId;
  const { user } = useAuthUser();
  const uid = user?.uid ?? '';
  const roomQuery = useRoom(id, { live: true });
  const linkedQuery = useRoomResidencies(id);
  const habitsQuery = useResidentHabits(id);
  const save = useSaveManualResidents();
  const add = useAddResident();
  const remove = useRemoveResident();
  const hydrated = usePublishDraftStore((state) => state.hydrated);
  const draft = usePublishDraftStore((state) => state.house);
  const setHouse = usePublishDraftStore((state) => state.setHouse);

  const mine = draft?.ownerId === uid ? draft : { ownerId: uid, manual: [], students: [] };
  const room = roomQuery.data;
  const manual = isNew ? mine.manual.map((m) => m.resident) : (room?.residents ?? []);

  return {
    isNew,
    room,
    manual,
    linked: isNew ? mine.students.map(toInvite) : (linkedQuery.data ?? []),
    ready: isNew ? hydrated && !!uid : !!room && !!linkedQuery.data,
    /** Os hábitos vieram agora do servidor: já se podem editar sem apagar nada. */
    habitsReady: isNew || (habitsQuery.data !== undefined && habitsQuery.isFetchedAfterMount),
    queries: isNew ? [] : [roomQuery, linkedQuery, habitsQuery],
    error: isNew ? null : roomQuery.error,
    saving: save.isPending || add.isPending,

    answersOf: (key: string | null): Answers =>
      (isNew
        ? mine.manual.find((m) => m.resident.key === key)?.answers
        : key
          ? habitsQuery.data?.[key]
          : undefined) ?? {},

    /** `index` a `null` acrescenta. */
    async saveManual(index: number | null, data: Resident, answers: Answers) {
      const key = (index === null ? null : manual[index]?.key) ?? newResidentKey();
      const resident = { ...data, key };
      const put = <T>(list: T[], item: T) =>
        index === null ? [...list, item] : list.map((old, i) => (i === index ? item : old));
      if (isNew) {
        setHouse({ ...mine, manual: put(mine.manual, { resident, answers }) });
        return;
      }
      await save.mutateAsync({
        roomId,
        ownerId: uid,
        residents: put(manual, resident),
        habits: { key, answers },
      });
    },

    async removeManual(index: number) {
      if (isNew) {
        setHouse({ ...mine, manual: mine.manual.filter((_, i) => i !== index) });
        return;
      }
      const key = manual[index]?.key;
      await save.mutateAsync({
        roomId,
        ownerId: uid,
        residents: manual.filter((_, i) => i !== index),
        habits: key ? { key, answers: null } : null,
      });
    },

    async invite(student: FoundStudent) {
      if (isNew) {
        const others = mine.students.filter((s) => s.id !== student.id);
        setHouse({ ...mine, students: [...others, student] });
        return;
      }
      await add.mutateAsync({ roomId, studentId: student.id });
    },

    async suggest(studentId: string, suggestion: Omit<Resident, 'consent'>) {
      await add.mutateAsync({ roomId, studentId, suggestion });
    },

    async removeLinked(residency: Residency) {
      if (isNew) {
        setHouse({ ...mine, students: mine.students.filter((s) => s.id !== residency.id) });
        return;
      }
      await remove.mutateAsync(residency.id);
    },
  };
}
export type House = ReturnType<typeof useHouse>;
