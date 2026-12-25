import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Button, ButtonText } from '@/components/ui/button';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser } from '@/features/auth/hooks';
import { ResidentCard } from '@/features/rooms/components/ResidentCard';
import { residentsLabel } from '@/features/rooms/residents';
import type { Room } from '@/features/rooms/schemas';
import { t } from '@/i18n';

import { CompatibilityCard } from './CompatibilityCard';

/** Quantos aparecem antes de "Ver todos". */
const VISIBLE = 3;

/**
 * "Quem vive nesta casa" no detalhe do quarto. Sem residentes só aparece ao dono,
 * para os poder adicionar.
 */
export function ResidentsSection({ room }: { room: Room }) {
  const router = useRouter();
  const { user } = useAuthUser();
  const [all, setAll] = useState(false);
  const isOwner = !!user && user.uid === room.ownerId;
  const residents = [...room.linkedResidents, ...room.residents];
  if (residents.length === 0 && !isOwner) return null;

  return (
    <VStack className="gap-3">
      <VStack className="gap-0.5">
        <Text bold className="text-typography-900">
          {t('Quem vive nesta casa')}
        </Text>
        <Text size="sm" className="text-typography-500">
          {residents.length > 0
            ? `${residentsLabel(residents.length)} · ${t('perfis anónimos')}`
            : t('Mostre quem já lá vive: os estudantes veem se combinam com a casa.')}
        </Text>
      </VStack>

      {(all ? residents : residents.slice(0, VISIBLE)).map((resident, index) => (
        // Não têm id de propósito: são anónimos.
        // biome-ignore lint/suspicious/noArrayIndexKey: a lista não muda de ordem
        <ResidentCard key={index} resident={resident} />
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
      ) : (
        <CompatibilityCard room={room} />
      )}
    </VStack>
  );
}
