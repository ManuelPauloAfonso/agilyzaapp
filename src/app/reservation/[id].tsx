import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarX } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DetailLoading } from '@/components/feedback/LoadFailedNotice';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser } from '@/features/auth/hooks';
import { useBooking } from '@/features/bookings/hooks';
import { t } from '@/i18n';
import { isFinalError } from '@/lib/errors';

/**
 * Destino de `https://agilyza.pt/app/reserva/<id>` (emails e notificações).
 * O mesmo link serve às duas partes: o senhorio vai para o pedido recebido e o
 * estudante para "Propostas de reserva".
 */
export default function ReservationLinkScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuthUser();
  const bookingQuery = useBooking(id);
  const { data: booking, error } = bookingQuery;
  // As regras só deixam ler os pedidos de que se é parte: para os outros, "não encontrada".
  const denied = isFinalError(error);

  if (booking && user) {
    return booking.landlordId === user.uid ? (
      <Redirect href={`/requests/${booking.id}`} />
    ) : (
      <Redirect href="/my-bookings" />
    );
  }

  if (booking === undefined && !denied) {
    return (
      <DetailLoading queries={[bookingQuery]}>
        <VStack className="gap-6 px-6" style={{ paddingTop: insets.top + 64 }}>
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </VStack>
      </DetailLoading>
    );
  }

  return (
    <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
      <Box className="bg-primary-50 h-14 w-14 items-center justify-center rounded-full">
        <Icon as={CalendarX} size="xl" className="text-primary-600" />
      </Box>
      <Text bold size="lg" className="text-typography-900 text-center">
        {t('Proposta não encontrada')}
      </Text>
      <Text size="sm" className="text-typography-500 text-center">
        {t('Esta proposta já não existe ou não pertence a esta conta.')}
      </Text>
      <Button onPress={() => router.replace('/')} className="mt-2 h-12 rounded-2xl px-6">
        <ButtonText>{t('Voltar ao início')}</ButtonText>
      </Button>
    </Box>
  );
}
