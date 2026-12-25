import { useLocalSearchParams, useRouter } from 'expo-router';
import { DetailLoading } from '@/components/feedback/LoadFailedNotice';
import { BookingCardSkeleton } from '@/components/feedback/skeletons';
import { FormScreen } from '@/components/navigation/FormScreen';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HouseResidents, houseSize } from '@/features/roommates/components/HouseResidents';
import { useHouse } from '@/features/roommates/house';
import { MAX_RESIDENTS } from '@/features/rooms/residents';
import { canHaveResidents } from '@/features/rooms/schemas';
import { t } from '@/i18n';
import { isFinalError } from '@/lib/errors';

/** Senhorio: quem vive na casa. Adicionar, completar, editar e remover. */
export default function ResidentsScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const router = useRouter();
  const house = useHouse(roomId);

  if (!house.ready && isFinalError(house.error)) {
    return (
      <FormScreen
        title={t('Quem vive na casa')}
        heading={t('Quarto não encontrado')}
        description={t('Este quarto pode já não estar disponível.')}
      />
    );
  }
  if (!house.ready) {
    return (
      <DetailLoading queries={house.queries}>
        <Box className="px-6 pt-24">
          <BookingCardSkeleton />
        </Box>
      </DetailLoading>
    );
  }

  const allowed = !house.room || canHaveResidents(house.room);
  const shown = house.linked.filter((r) => r.status === 'active').length + house.manual.length;

  return (
    <FormScreen
      title={t('Quem vive na casa')}
      heading={
        !allowed
          ? t('Casa com 1 quarto')
          : shown === 1
            ? t('1 residente no anúncio')
            : t('{{count}} residentes no anúncio', { count: shown })
      }
      description={
        allowed
          ? t('No anúncio os perfis são anónimos. Os nomes só os vê aqui.')
          : t('O anúncio só mostra residentes com 2 quartos ou mais. Mude o número em "Editar".')
      }
      footer={
        <Button
          onPress={() => router.push({ pathname: '/residents/[roomId]/add', params: { roomId } })}
          disabled={!allowed || houseSize(house) >= MAX_RESIDENTS}
          className="h-14 rounded-2xl"
        >
          <ButtonText>{t('Adicionar residente')}</ButtonText>
        </Button>
      }
    >
      <HouseResidents roomId={roomId} house={house} />
    </FormScreen>
  );
}
