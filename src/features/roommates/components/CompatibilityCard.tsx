import { useRouter } from 'expo-router';
import { CircleCheck, Heart, HeartHandshake, type LucideIcon, Scale } from 'lucide-react-native';
import type React from 'react';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import { hobbyLabel } from '@/features/hobbies/hobbies';
import { Tag } from '@/features/rooms/components/ResidentCard';
import { inCommon } from '@/features/rooms/residents';
import type { Room } from '@/features/rooms/schemas';
import { useMyProfile } from '@/features/users/hooks';
import { t } from '@/i18n';

import { useCompareRoommates, useMyRoommateProfile } from '../hooks';
import { QUESTIONS } from '../questions';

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

/** O que o estudante tem em comum com quem vive na casa. Indicação, não garantia. */
export function CompatibilityCard({ room }: { room: Room }) {
  const router = useRouter();
  const { data: account } = useMyProfile();
  const isStudent = account?.accountType === 'student';
  const { data: mine } = useMyRoommateProfile();
  const answered = !!mine && Object.keys(mine.answers).length > 0;
  const linked = room.linkedResidents.length > 0;
  const habits = useCompareRoommates(room.id, isStudent && answered && linked);

  if (!isStudent || mine === undefined) return null;

  const residents = [...room.linkedResidents, ...room.residents];
  const common = inCommon({ hobbies: account.hobbies ?? [], course: account.course }, residents);
  const same = habits.data?.same ?? [];
  const adapt = habits.data?.adapt ?? [];
  const nothing = [...common.points, ...common.hobbies, ...same, ...adapt].length === 0;

  return (
    <SectionCard>
      <Text bold className="text-typography-900">
        {t('Combinas com esta casa?')}
      </Text>

      <Group icon={CircleCheck} title={t('Pontos de compatibilidade')} labels={common.points} />
      <Group
        icon={Heart}
        title={t('Interesses em comum')}
        labels={common.hobbies.map(hobbyLabel)}
      />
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

      {habits.isLoading ? <Skeleton className="h-8 w-3/4" /> : null}

      {!answered ? (
        <>
          <Text size="sm" className="text-typography-500">
            {t(
              'Responde a 9 perguntas sobre limpeza, horários e convívio para comparares hábitos.',
            )}
          </Text>
          <Button
            variant="outline"
            onPress={() => router.push('/roommate-profile')}
            className="h-12 rounded-2xl"
          >
            <ButtonText>{t('Responder ao questionário')}</ButtonText>
          </Button>
        </>
      ) : habits.isLoading ? null : (
        <>
          {!habits.data?.known ? (
            <Text size="sm" className="text-typography-500">
              {t('Ainda não sabemos os hábitos de quem vive aqui.')}
            </Text>
          ) : nothing ? (
            <Text size="sm" className="text-typography-500">
              {t('Não encontrámos nada em comum, nem diferenças importantes.')}
            </Text>
          ) : null}
          <Text size="xs" className="text-typography-400">
            {t('É uma indicação, não uma garantia. Conversa com o senhorio e visita a casa.')}
          </Text>
        </>
      )}
    </SectionCard>
  );
}
