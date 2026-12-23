import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarX } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Skeleton } from '@/components/feedback/Skeleton';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser } from '@/features/auth/hooks';
import { useBooking } from '@/features/bookings/hooks';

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
  const { data: booking, isPending, isError, error, refetch } = useBooking(id);
  // As regras só deixam ler os pedidos de que se é parte: para os outros, "não encontrada".
  const denied = (error as { code?: string } | null)?.code === 'permission-denied';

  if (booking && user) {
    return booking.landlordId === user.uid ? (
      <Redirect href={`/requests/${booking.id}`} />
    ) : (
      <Redirect href="/my-bookings" />
    );
  }

  if (isPending) {
    return (
      <Box className="bg-background-0 flex-1">
        <VStack className="gap-6 px-6" style={{ paddingTop: insets.top + 64 }}>
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </VStack>
      </Box>
    );
  }

  if (isError && !denied) {
    return (
      <VStack className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
        <Text bold size="lg" className="text-typography-900 text-center">
          Não foi possível carregar
        </Text>
        <Text size="sm" className="text-typography-500 text-center">
          Verifique a ligação e tente de novo.
        </Text>
        <Button onPress={() => void refetch()} className="mt-2 h-12 rounded-2xl px-6">
          <ButtonText>Tentar de novo</ButtonText>
        </Button>
      </VStack>
    );
  }

  return (
    <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
      <Box className="bg-primary-50 h-14 w-14 items-center justify-center rounded-full">
        <Icon as={CalendarX} size="xl" className="text-primary-600" />
      </Box>
      <Text bold size="lg" className="text-typography-900 text-center">
        Proposta não encontrada
      </Text>
      <Text size="sm" className="text-typography-500 text-center">
        Esta proposta já não existe ou não pertence a esta conta.
      </Text>
      <Button onPress={() => router.replace('/')} className="mt-2 h-12 rounded-2xl px-6">
        <ButtonText>Voltar ao início</ButtonText>
      </Button>
    </Box>
  );
}
