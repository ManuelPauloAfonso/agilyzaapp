import { CalendarCheck, CalendarX, CircleCheck, RotateCcw } from 'lucide-react-native';

import { dialog } from '@/components/dialog';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { Box } from '@/components/ui/box';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useMyRooms, useUpdateRoomStatus } from '@/features/rooms/hooks';

import { useSetBookingReserved } from '../hooks';
import type { Booking } from '../schemas';

const DATE_FORMAT = new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'short' });

/**
 * Pedido aceite, do lado do senhorio: as duas decisões ficam sempre à vista.
 * - Reservar estas datas (ou libertá-las): bloqueia o período para outros pedidos.
 * - Marcar o quarto como arrendado (ou disponível): tira-o da pesquisa.
 * Aceitar vários pedidos continua possível; quem fica com o quarto decide-se aqui.
 */
export function AcceptedBookingActions({ booking }: { booking: Booking }) {
  const toast = useFeedbackToast();
  const setReserved = useSetBookingReserved();
  const updateRoomStatus = useUpdateRoomStatus();
  const { data: rooms } = useMyRooms();
  const roomStatus = rooms?.find((r) => r.id === booking.roomId)?.status;
  const rented = roomStatus === 'rented';

  const toggleReserved = async () => {
    const reserve = !booking.reserved;
    const r = await dialog.confirm({
      icon: reserve ? CalendarCheck : CalendarX,
      title: reserve ? 'Reservar estas datas?' : 'Libertar estas datas?',
      message: reserve
        ? `As datas de ${booking.student.name} ficam bloqueadas: os pedidos pendentes que chocam com elas são recusados e os novos estudantes veem-nas como reservadas.`
        : 'Outros estudantes voltam a poder pedir o quarto para estas datas.',
      confirmLabel: reserve ? 'Reservar' : 'Libertar datas',
      destructive: !reserve,
    });
    if (!r.ok) return;
    setReserved.mutate(
      { bookingId: booking.id, reserved: reserve },
      {
        onSuccess: () => toast.success(reserve ? 'Datas reservadas' : 'Datas libertadas'),
        onError: (error) =>
          void dialog.fromError(error, {
            title: 'Não foi possível atualizar a reserva',
            onRetry: () => void toggleReserved(),
          }),
      },
    );
  };

  const toggleRented = async () => {
    const next = rented ? 'available' : 'rented';
    const r = await dialog.confirm({
      icon: rented ? RotateCcw : CircleCheck,
      title: rented ? 'Marcar como disponível?' : 'Marcar como arrendado?',
      message: rented
        ? 'O quarto volta a aparecer na pesquisa e a receber pedidos.'
        : 'O quarto deixa de aparecer na pesquisa e de receber pedidos novos.',
      confirmLabel: rented ? 'Marcar como disponível' : 'Marcar como arrendado',
    });
    if (!r.ok) return;
    updateRoomStatus.mutate(
      { roomId: booking.roomId, status: next },
      {
        onSuccess: () =>
          toast.success(rented ? 'Quarto disponível' : 'Quarto marcado como arrendado'),
        onError: (error) =>
          void dialog.fromError(error, {
            title: 'Não foi possível atualizar o quarto',
            onRetry: () => void toggleRented(),
          }),
      },
    );
  };

  return (
    <VStack className="bg-background-50 gap-3 rounded-2xl p-4">
      <HStack className="items-center justify-between gap-2">
        <HStack className="flex-1 items-center gap-2">
          <Icon as={CalendarCheck} size="sm" className="text-typography-500" />
          <Text size="sm" className="text-typography-700 font-body-medium">
            {`${DATE_FORMAT.format(booking.moveInDate)} · ${booking.durationMonths} ${booking.durationMonths === 1 ? 'mês' : 'meses'}`}
          </Text>
        </HStack>
        {booking.reserved ? (
          <Box className="bg-primary-50 rounded-lg px-2 py-1">
            <Text size="sm" className="text-primary-700 font-body-medium">
              Reservado
            </Text>
          </Box>
        ) : null}
        {rented ? (
          <Box className="bg-background-100 rounded-lg px-2 py-1">
            <Text size="sm" className="text-typography-500 font-body-medium">
              Arrendado
            </Text>
          </Box>
        ) : null}
      </HStack>

      <HStack className="gap-3">
        <Button
          onPress={() => void toggleReserved()}
          variant={booking.reserved ? 'outline' : 'solid'}
          disabled={setReserved.isPending}
          className="h-12 flex-1 rounded-2xl"
        >
          {setReserved.isPending && (
            <ButtonSpinner color={booking.reserved ? undefined : 'white'} />
          )}
          <ButtonText>{booking.reserved ? 'Libertar datas' : 'Reservar datas'}</ButtonText>
        </Button>
        <Button
          onPress={() => void toggleRented()}
          variant="outline"
          disabled={updateRoomStatus.isPending || !roomStatus}
          className="h-12 flex-1 rounded-2xl"
        >
          {updateRoomStatus.isPending && <ButtonSpinner />}
          <ButtonText>{rented ? 'Reabrir quarto' : 'Marcar arrendado'}</ButtonText>
        </Button>
      </HStack>
    </VStack>
  );
}
