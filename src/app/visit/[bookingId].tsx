import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { dialog } from '@/components/dialog';
import { DetailLoading } from '@/components/feedback/LoadFailedNotice';
import { BookingCardSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { FormScreen } from '@/components/navigation/FormScreen';
import { Box } from '@/components/ui/box';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { DateTimeField } from '@/features/bookings/components/DateTimeField';
import { useReceivedRequests, useScheduleVisit } from '@/features/bookings/hooks';
import type { Booking } from '@/features/bookings/schemas';
import {
  formatVisit,
  freeVisitDate,
  isValidVisitDate,
  visitAtSameTime,
} from '@/features/bookings/visit';
import { t } from '@/i18n';
import { isFinalError } from '@/lib/errors';

/**
 * Senhorio marca a visita. Numa proposta pendente também a aceita; numa já aceite
 * só muda a data. Nunca duas visitas à mesma hora (o servidor confirma, também do
 * lado do estudante).
 */
function VisitForm({ booking, all }: { booking: Booking; all: Booking[] }) {
  const router = useRouter();
  const toast = useFeedbackToast();
  const schedule = useScheduleVisit();
  // Só ao abrir: a data escolhida não muda quando chegam dados novos.
  const [accepting] = useState(booking.status === 'pending');
  const [date, setDate] = useState(() =>
    booking.visitAt && isValidVisitDate(booking.visitAt) ? booking.visitAt : freeVisitDate(all),
  );
  const inFuture = isValidVisitDate(date);
  const taken = visitAtSameTime(all, booking.id, date);

  const submit = async () => {
    try {
      await schedule.mutateAsync({ booking, visitAt: date });
      toast.success(
        accepting ? t('Proposta aceite') : t('Visita marcada'),
        t('{{name}} vai receber a data: {{visitAt}}.', {
          name: booking.student.name,
          visitAt: formatVisit(date),
        }),
      );
      router.back();
    } catch (error) {
      void dialog.fromError(error, {
        title: accepting ? t('Não foi possível aceitar') : t('Não foi possível marcar a visita'),
        // Hora ocupada: repetir daria o mesmo, é preciso escolher outra.
        onRetry: isFinalError(error) ? undefined : () => void submit(),
      });
    }
  };

  return (
    <FormScreen
      title={accepting ? t('Aceitar proposta') : t('Marcar visita')}
      heading={t('Quando é a visita?')}
      description={t('Escolha quando {{name}} pode visitar {{title}}.', {
        name: booking.student.name,
        title: booking.room.title,
      })}
      footer={
        <Button
          onPress={() => void submit()}
          disabled={!inFuture || !!taken || schedule.isPending}
          className="h-14 rounded-2xl"
        >
          {schedule.isPending ? <ButtonSpinner color="white" /> : null}
          <ButtonText>{accepting ? t('Aceitar e enviar data') : t('Enviar data')}</ButtonText>
        </Button>
      }
    >
      <DateTimeField value={date} onChange={setDate} />
      {inFuture && !taken ? null : (
        <Text size="sm" className="text-error-600">
          {taken
            ? t('Já tem uma visita a esta hora com {{name}}, em {{title}}. Escolha outra hora.', {
                name: taken.student.name,
                title: taken.room.title,
              })
            : t('Escolha uma data e hora no futuro.')}
        </Text>
      )}
      <Text size="sm" className="text-typography-500">
        {t('Se depois da visita ficar com o quarto, marque-o como arrendado em "Aceites".')}
      </Text>
    </FormScreen>
  );
}

export default function VisitScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const requests = useReceivedRequests();
  const booking = requests.data?.find((b) => b.id === bookingId);

  if (!requests.data) {
    return (
      <DetailLoading queries={[requests]}>
        <Box className="px-6 pt-24">
          <BookingCardSkeleton />
        </Box>
      </DetailLoading>
    );
  }
  if (!booking) {
    return (
      <FormScreen
        title={t('Marcar visita')}
        heading={t('Proposta não encontrada')}
        description={t('Pode ter sido cancelada pelo estudante.')}
      />
    );
  }
  return <VisitForm booking={booking} all={requests.data} />;
}
