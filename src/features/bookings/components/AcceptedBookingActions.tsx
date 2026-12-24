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
import { locale, t } from '@/i18n';

import { useSetBookingReserved } from '../hooks';
import type { Booking } from '../schemas';
import { formatVisit } from '../visit';

const DATE_FORMAT = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' });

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
      title: t('Libertar estas datas?'),
      message: t('Outros estudantes voltam a poder enviar propostas para estas datas.'),
      confirmLabel: t('Libertar datas'),
      destructive: true,
    });
    if (!r.ok) return;
    setReserved.mutate(
      { bookingId: booking.id, reserved: false },
      {
        onSuccess: () => toast.success(t('Datas libertadas')),
        onError: (error) =>
          void dialog.fromError(error, {
            title: t('Não foi possível libertar as datas'),
            onRetry: () => void releaseDates(),
          }),
      },
    );
  };

  const toggleRented = async () => {
    const next = rented ? 'available' : 'rented';
    const r = await dialog.confirm({
      icon: rented ? RotateCcw : CircleCheck,
      title: rented ? t('Marcar como disponível?') : t('Marcar como arrendado?'),
      message: rented
        ? t('O quarto volta a aparecer na pesquisa e a receber propostas.')
        : t('O quarto deixa de aparecer na pesquisa e de receber propostas novas.'),
      confirmLabel: rented ? t('Marcar como disponível') : t('Marcar como arrendado'),
    });
    if (!r.ok) return;
    updateRoomStatus.mutate(
      { roomId: booking.roomId, status: next },
      {
        onSuccess: () =>
          toast.success(rented ? t('Quarto disponível') : t('Quarto marcado como arrendado')),
        onError: (error) =>
          void dialog.fromError(error, {
            title: t('Não foi possível atualizar o quarto'),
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
            {t('Entrada a {{moveInDate}} · {{durationMonths}} {{unit}}', {
              moveInDate: DATE_FORMAT.format(booking.moveInDate),
              durationMonths: booking.durationMonths,
              unit: booking.durationMonths === 1 ? t('mês') : t('meses'),
            })}
          </Text>
        </HStack>
        {booking.reserved ? (
          <Box className="bg-primary-50 rounded-lg px-2 py-1">
            <Text size="sm" className="text-primary-700 font-body-medium">
              {t('Reservado')}
            </Text>
          </Box>
        ) : null}
        {rented ? (
          <Box className="bg-background-100 rounded-lg px-2 py-1">
            <Text size="sm" className="text-typography-500 font-body-medium">
              {t('Arrendado')}
            </Text>
          </Box>
        ) : null}
      </HStack>

      {booking.visitAt ? (
        <Text size="sm" className="text-typography-600">
          {t('Visita: {{visitAt}}', { visitAt: formatVisit(booking.visitAt) })}
        </Text>
      ) : null}

      <VStack className="gap-3">
        {rented ? null : (
          <Button onPress={onSchedule} variant="outline" className="h-12 rounded-2xl">
            <ButtonText>{booking.visitAt ? t('Mudar visita') : t('Marcar visita')}</ButtonText>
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
            <ButtonText>{t('Libertar datas')}</ButtonText>
          </Button>
        ) : null}
        <Button
          onPress={() => void toggleRented()}
          variant="outline"
          disabled={updateRoomStatus.isPending || !roomStatus}
          className="h-12 rounded-2xl"
        >
          {updateRoomStatus.isPending && <ButtonSpinner />}
          <ButtonText>{rented ? t('Reabrir quarto') : t('Marcar arrendado')}</ButtonText>
        </Button>
      </VStack>
    </VStack>
  );
}
