import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Button, ButtonText } from '@/components/ui/button';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser } from '@/features/auth/hooks';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import { ResidentCard } from '@/features/rooms/components/ResidentCard';
import { residentsLabel } from '@/features/rooms/residents';
import { canHaveResidents, type Room } from '@/features/rooms/schemas';
import { t } from '@/i18n';

import { ResidentMatch, useHouseMatch } from './ResidentMatch';

/** Quantos aparecem antes de "Ver todos". */
const VISIBLE = 3;

/**
 * "Quem vive nesta casa" no detalhe do quarto, com o match do estudante em cada
 * pessoa. Só em casas com 2 quartos ou mais; sem residentes, só aparece ao dono.
 */
export function ResidentsSection({ room }: { room: Room }) {
  const router = useRouter();
  const { user } = useAuthUser();
  const [all, setAll] = useState(false);
  const isOwner = !!user && user.uid === room.ownerId;
  const residents = [...room.linkedResidents, ...room.residents];
  const match = useHouseMatch(room, residents);
  if (!canHaveResidents(room) || (residents.length === 0 && !isOwner)) return null;

  return (
    <VStack className="gap-3">
      <VStack className="gap-0.5">
        <Text bold className="text-typography-900">
          {t('Quem vive nesta casa')}
        </Text>
        <Text size="sm" className="text-typography-500">
          {residents.length > 0
            ? `${residentsLabel(residents.length)} · ${t('perfis anónimos')}`
            : t('Mostre quem já lá vive: os estudantes veem se combinam com cada pessoa.')}
        </Text>
      </VStack>

      {(all ? residents : residents.slice(0, VISIBLE)).map((resident, index) => (
        <ResidentCard key={resident.key ?? index} resident={resident}>
          {match ? <ResidentMatch resident={resident} match={match} /> : null}
        </ResidentCard>
      ))}
      {residents.length > VISIBLE ? (
        <Pressable
          onPress={() => setAll((v) => !v)}
          accessibilityRole="button"
          className="self-start py-1"
        >
          <Text className="text-primary-600 font-body-medium">
            {all ? t('Ver menos') : t('Ver todos ({{count}})', { count: residents.length })}
          </Text>
        </Pressable>
      ) : null}

      {isOwner ? (
        <Button
          variant="outline"
          onPress={() => router.push(`/residents/${room.id}`)}
          className="h-12 rounded-2xl"
        >
          <ButtonText>
            {residents.length > 0 ? t('Gerir residentes') : t('Adicionar residentes')}
          </ButtonText>
        </Button>
      ) : match && !match.answered ? (
        <SectionCard>
          <Text size="sm" className="text-typography-500">
            {t(
              'Responde a 9 perguntas sobre limpeza, horários e convívio para veres o match com cada pessoa.',
            )}
          </Text>
          <Button
            variant="outline"
            onPress={() => router.push('/roommate-profile')}
            className="h-12 rounded-2xl"
          >
            <ButtonText>{t('Responder ao questionário')}</ButtonText>
          </Button>
        </SectionCard>
      ) : match ? (
        <Text size="xs" className="text-typography-400">
          {t('É uma indicação, não uma garantia. Conversa com o senhorio e visita a casa.')}
        </Text>
      ) : null}
    </VStack>
  );
}
