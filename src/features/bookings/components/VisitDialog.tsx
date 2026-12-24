import { CalendarCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { AppDialog, dialog } from '@/components/dialog';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { isFinalError } from '@/lib/errors';
import { waitForModalClose } from '@/lib/modal';

import { useReceivedRequests, useScheduleVisit } from '../hooks';
import type { Booking } from '../schemas';
import {
  defaultVisitDate,
  formatVisit,
  freeVisitDate,
  isValidVisitDate,
  visitAtSameTime,
} from '../visit';
import { DateTimeField } from './DateTimeField';

/**
 * Senhorio marca a visita. Numa proposta pendente também a aceita; numa já
 * aceite só muda a data. Não deixa marcar duas visitas para o mesmo dia e hora (o
 * servidor confirma, também do lado do estudante). O estudante recebe a data por notificação e na conversa.
 */
export function VisitDialog({ target, onClose }: { target: Booking | null; onClose: () => void }) {
  const [date, setDate] = useState(defaultVisitDate);
  const schedule = useScheduleVisit();
  const accepting = target?.status === 'pending';
  const { data: requests } = useReceivedRequests();
  const inFuture = isValidVisitDate(date);
  const taken = visitAtSameTime(requests ?? [], target?.id, date);

  // biome-ignore lint/correctness/useExhaustiveDependencies: só ao abrir, para não mudar a data escolhida.
  useEffect(() => {
    if (!target) return;
    setDate(
      target.visitAt && isValidVisitDate(target.visitAt)
        ? target.visitAt
        : freeVisitDate(requests ?? []),
    );
  }, [target]);

  const submit = async (booking: Booking, visitAt: Date) => {
    const accepted = booking.status === 'pending';
    try {
      await schedule.mutateAsync({ booking, visitAt });
      onClose();
      await waitForModalClose();
      void dialog.success({
        icon: CalendarCheck,
        title: accepted ? t('Proposta aceite') : t('Visita marcada'),
        message: t(
          '{{name}} vai receber a data: {{visitAt}}. Se depois da visita ficar com o quarto, marque-o como arrendado em "Aceites".',
          { name: booking.student.name, visitAt: formatVisit(visitAt) },
        ),
      });
    } catch (error) {
      onClose();
      await waitForModalClose();
      void dialog.fromError(error, {
        title: accepted ? t('Não foi possível aceitar') : t('Não foi possível marcar a visita'),
        // Hora ocupada: repetir daria o mesmo, é preciso escolher outra.
        onRetry: isFinalError(error) ? undefined : () => void submit(booking, visitAt),
      });
    }
  };

  return (
    <AppDialog
      visible={!!target}
      onRequestClose={schedule.isPending ? undefined : onClose}
      icon={CalendarCheck}
      title={accepting ? t('Aceitar proposta') : t('Marcar visita')}
      message={
        target
          ? t('Escolha quando {{name}} pode visitar {{title}}.', {
              name: target.student.name,
              title: target.room.title,
            })
          : undefined
      }
      primary={{
        label: accepting ? t('Aceitar e enviar data') : t('Enviar data'),
        onPress: () => {
          if (target) void submit(target, date);
        },
        disabled: !inFuture || !!taken,
        loading: schedule.isPending,
      }}
      secondary={{ label: t('Cancelar'), onPress: onClose, disabled: schedule.isPending }}
    >
      <DateTimeField value={date} onChange={setDate} />
      {inFuture && !taken ? null : (
        <Text size="sm" className="text-error-600 text-center">
          {taken
            ? t('Já tem uma visita a esta hora com {{name}}, em {{title}}. Escolha outra hora.', {
                name: taken.student.name,
                title: taken.room.title,
              })
            : t('Escolha uma data e hora no futuro.')}
        </Text>
      )}
    </AppDialog>
  );
}
