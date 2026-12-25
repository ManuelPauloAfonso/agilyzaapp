import { useRouter } from 'expo-router';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Button, ButtonText } from '@/components/ui/button';
import { VStack } from '@/components/ui/vstack';
import { HouseResidents, houseSize } from '@/features/roommates/components/HouseResidents';
import type { House } from '@/features/roommates/house';
import { t } from '@/i18n';

import { MAX_RESIDENTS } from '../../residents';
import { StepHeading } from './StepHeading';

/** Quem já vive na casa: os mesmos ecrãs de "Quem vive na casa". */
export function ResidentsStep({ roomId, house }: { roomId: string; house: House }) {
  const router = useRouter();
  return (
    <VStack className="gap-6">
      <StepHeading
        title={t('Quem já vive na casa')}
        subtitle={t(
          'Opcional. No anúncio os perfis são anónimos e cada estudante vê o match com cada pessoa.',
        )}
      />
      {house.ready ? (
        <HouseResidents roomId={roomId} house={house} />
      ) : (
        <Skeleton className="h-32 w-full rounded-2xl" />
      )}
      <Button
        variant="outline"
        onPress={() => router.push({ pathname: '/residents/[roomId]/add', params: { roomId } })}
        disabled={!house.ready || houseSize(house) >= MAX_RESIDENTS}
        className="h-14 rounded-2xl"
      >
        <ButtonText>{t('Adicionar residente')}</ButtonText>
      </Button>
    </VStack>
  );
}
