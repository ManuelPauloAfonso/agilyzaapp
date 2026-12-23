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
import { formatVisit } from '../visit';

const DATE_FORMAT = new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'short' });

/**
 * Proposta aceite, do lado do senhorio: a visita (que se pode mudar) e, depois
 * dela, marcar o quarto como arrendado ou voltar a abri-lo. "Libertar datas" só aparece
 * em pedidos antigos, de quando se reservavam datas.
 */
export function AcceptedBookingActions({
  booking,
  onSchedule,
}: {
  booking: Booking;
  /** Abre o `VisitDialog` do ecrã. */
  onSchedule: () => void;
}) {
  const toast = useFeedbackToast();
  const setReserved = useSetBookingReserved();
  const updateRoomStatus = useUpdateRoomStatus();
  const { data: rooms } = useMyRooms();
  const roomStatus = rooms?.find((r) => r.id === booking.roomId)?.status;
  const rented = roomStatus === 'rented';

  const releaseDates = async () => {
    const r = await dialog.confirm({
      icon: CalendarX,
      title: 'Libertar estas datas?',
      message: 'Outros estudantes voltam a poder enviar propostas para estas datas.',
      confirmLabel: 'Libertar datas',
      destructive: true,
    });
    if (!r.ok) return;
    setReserved.mutate(
      { bookingId: booking.id, reserved: false },
      {
        onSuccess: () => toast.success('Datas libertadas'),
        onError: (error) =>
          void dialog.fromError(error, {
            title: 'Não foi possível libertar as datas',
            onRetry: () => void releaseDates(),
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
        ? 'O quarto volta a aparecer na pesquisa e a receber propostas.'
        : 'O quarto deixa de aparecer na pesquisa e de receber propostas novas.',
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
            {`Entrada a ${DATE_FORMAT.format(booking.moveInDate)} · ${booking.durationMonths} ${booking.durationMonths === 1 ? 'mês' : 'meses'}`}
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

      {booking.visitAt ? (
        <Text size="sm" className="text-typography-600">
          {`Visita: ${formatVisit(booking.visitAt)}`}
        </Text>
      ) : null}

      <VStack className="gap-3">
        {rented ? null : (
          <Button onPress={onSchedule} variant="outline" className="h-12 rounded-2xl">
            <ButtonText>{booking.visitAt ? 'Mudar visita' : 'Marcar visita'}</ButtonText>
          </Button>
        )}
        {booking.reserved ? (
          <Button
            onPress={() => void releaseDates()}
            variant="outline"
            disabled={setReserved.isPending}
            className="h-12 rounded-2xl"
          >
            {setReserved.isPending && <ButtonSpinner />}
            <ButtonText>Libertar datas</ButtonText>
          </Button>
        ) : null}
        <Button
          onPress={() => void toggleRented()}
          variant="outline"
          disabled={updateRoomStatus.isPending || !roomStatus}
          className="h-12 rounded-2xl"
        >
          {updateRoomStatus.isPending && <ButtonSpinner />}
          <ButtonText>{rented ? 'Reabrir quarto' : 'Marcar arrendado'}</ButtonText>
        </Button>
      </VStack>
    </VStack>
  );
}
