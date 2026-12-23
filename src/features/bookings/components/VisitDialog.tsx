import { CalendarCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';

import { AppDialog, dialog } from '@/components/dialog';
import { Text } from '@/components/ui/text';
import { waitForModalClose } from '@/lib/modal';

import { useScheduleVisit } from '../hooks';
import type { Booking } from '../schemas';
import { defaultVisitDate, formatVisit, isValidVisitDate } from '../visit';
import { DateTimeField } from './DateTimeField';

/**
 * Senhorio marca a visita. Numa proposta pendente também a aceita; numa já
 * aceite só muda a data. O estudante recebe a data por notificação e na conversa.
 */
export function VisitDialog({ target, onClose }: { target: Booking | null; onClose: () => void }) {
  const [date, setDate] = useState(defaultVisitDate);
  const schedule = useScheduleVisit();
  const accepting = target?.status === 'pending';
  const valid = isValidVisitDate(date);

  useEffect(() => {
    if (!target) return;
    setDate(
      target.visitAt && isValidVisitDate(target.visitAt) ? target.visitAt : defaultVisitDate(),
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
        title: accepted ? 'Proposta aceite' : 'Visita marcada',
        message: `${booking.student.name} vai receber a data: ${formatVisit(visitAt)}. Se depois da visita ficar com o quarto, marque-o como arrendado em "Aceites".`,
      });
    } catch (error) {
      onClose();
      await waitForModalClose();
      void dialog.fromError(error, {
        title: accepted ? 'Não foi possível aceitar' : 'Não foi possível marcar a visita',
        onRetry: () => void submit(booking, visitAt),
      });
    }
  };

  return (
    <AppDialog
      visible={!!target}
      onRequestClose={schedule.isPending ? undefined : onClose}
      icon={CalendarCheck}
      title={accepting ? 'Aceitar proposta' : 'Marcar visita'}
      message={
        target
          ? `Escolha quando ${target.student.name} pode visitar ${target.room.title}.`
          : undefined
      }
      primary={{
        label: accepting ? 'Aceitar e enviar data' : 'Enviar data',
        onPress: () => {
          if (target) void submit(target, date);
        },
        disabled: !valid,
        loading: schedule.isPending,
      }}
      secondary={{ label: 'Cancelar', onPress: onClose, disabled: schedule.isPending }}
    >
      <DateTimeField value={date} onChange={setDate} />
      {valid ? null : (
        <Text size="sm" className="text-error-600 text-center">
          Escolha uma data e hora no futuro.
        </Text>
      )}
    </AppDialog>
  );
}
