import { CircleCheck, HeartHandshake, type LucideIcon, Scale } from 'lucide-react-native';
import type React from 'react';
import { Skeleton } from '@/components/feedback/Skeleton';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { hobbyLabel } from '@/features/hobbies/hobbies';
import { Tag } from '@/features/rooms/components/ResidentCard';
import { inCommon, type Resident } from '@/features/rooms/residents';
import type { Room } from '@/features/rooms/schemas';
import { useMyProfile } from '@/features/users/hooks';
import { t } from '@/i18n';

import type { ResidentHabitsMatch } from '../api';
import { useCompareRoommates, useMyRoommateProfile } from '../hooks';
import { QUESTIONS } from '../questions';

/** O match do estudante com a casa. `null` para quem não é estudante. */
export function useHouseMatch(room: Room, residents: Resident[]) {
  const { data: account } = useMyProfile();
  const student = account?.accountType === 'student' ? account : null;
  const { data: mine } = useMyRoommateProfile();
  const answered = !!mine && Object.keys(mine.answers).length > 0;
  const habits = useCompareRoommates(
    room.id,
    residents.map((r) => r.key ?? '').join(','),
    !!student && residents.length > 0,
  );
  if (!student || mine === undefined) return null;
  return {
    me: { hobbies: student.hobbies ?? [], course: student.course },
    answered,
    loading: habits.isLoading,
    failed: habits.isError && !habits.data,
    myKey: habits.data?.me ?? null,
    habitsOf: (key: string | null) => habits.data?.residents.find((r) => r.key === key),
  };
}
export type HouseMatch = NonNullable<ReturnType<typeof useHouseMatch>>;

function Group({
  icon,
  title,
  labels,
}: {
  icon: LucideIcon;
  title: string;
  labels: readonly string[];
}): React.ReactNode {
  if (labels.length === 0) return null;
  return (
    <VStack className="gap-2">
      <HStack className="items-center gap-2">
        <Icon as={icon} size="sm" className="text-primary-600" />
        <Text size="sm" className="text-typography-700 font-body-medium flex-1">
          {title}
        </Text>
      </HStack>
      <HStack space="sm" className="flex-wrap">
        {labels.map((label) => (
          <Tag key={label}>{label}</Tag>
        ))}
      </HStack>
    </VStack>
  );
}

/** Porque é que não há hábitos para mostrar, se for o caso. */
function habitsNote(match: HouseMatch, habits: ResidentHabitsMatch | undefined, empty: boolean) {
  if (!match.answered) return null;
  if (match.failed) return t('Não foi possível comparar os hábitos agora.');
  if (!habits?.known) return t('Ainda não sabemos os hábitos desta pessoa.');
  return empty ? t('Nada em comum, nem diferenças importantes.') : null;
}

/** "Match contigo", dentro do cartão de cada residente. */
export function ResidentMatch({ resident, match }: { resident: Resident; match: HouseMatch }) {
  if (match.myKey && match.myKey === resident.key) {
    return (
      <Text size="sm" className="text-typography-500">
        {t('És tu.')}
      </Text>
    );
  }
  const common = inCommon(match.me, resident);
  const habits = match.habitsOf(resident.key);
  const same = habits?.same ?? [];
  const adapt = habits?.adapt ?? [];
  const labels = [...common.points, ...common.hobbies.map(hobbyLabel)];
  const empty = labels.length + same.length + adapt.length === 0;
  const loading = match.answered && match.loading;
  const note = loading ? null : habitsNote(match, habits, empty);
  if (empty && !note && !loading) return null;

  return (
    <VStack className="border-outline-100 gap-3 border-t pt-3">
      <Text bold className="text-primary-600">
        {t('Match contigo')}
      </Text>
      <Group icon={CircleCheck} title={t('Em comum')} labels={labels} />
      <Group
        icon={HeartHandshake}
        title={t('Hábitos parecidos')}
        labels={same.map((key) => QUESTIONS[key].label)}
      />
      <Group
        icon={Scale}
        title={t('Pode exigir adaptação')}
        labels={adapt.map((key) => QUESTIONS[key].label)}
      />
      {loading ? <Skeleton className="h-8 w-3/4" /> : null}
      {note ? (
        <Text size="sm" className="text-typography-500">
          {note}
        </Text>
      ) : null}
    </VStack>
  );
}
