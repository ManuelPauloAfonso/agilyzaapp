import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { dialog } from '@/components/dialog';
import { DetailLoading } from '@/components/feedback/LoadFailedNotice';
import { BookingCardSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { FormScreen } from '@/components/navigation/FormScreen';
import { Box } from '@/components/ui/box';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { Text } from '@/components/ui/text';
import { addHobby } from '@/features/hobbies/hobbies';
import type { Residency } from '@/features/roommates/api';
import {
  useAddResident,
  useRoomResidencies,
  useSaveManualResidents,
} from '@/features/roommates/hooks';
import { ResidentForm } from '@/features/rooms/components/ResidentForm';
import { useRoom } from '@/features/rooms/hooks';
import {
  draftToResident,
  emptyResidentDraft,
  type ResidentDraft,
  type ResidentErrors,
  residentToDraft,
} from '@/features/rooms/residents';
import type { Room } from '@/features/rooms/schemas';
import { t } from '@/i18n';

/** Perfil manual (novo ou `index`), ou dados sugeridos a um estudante por confirmar. */
function EditForm({
  room,
  index,
  residency,
}: {
  room: Room;
  index: number | null;
  residency?: Residency;
}) {
  const router = useRouter();
  const toast = useFeedbackToast();
  const saveManual = useSaveManualResidents(room.id);
  const suggest = useAddResident();
  const [errors, setErrors] = useState<ResidentErrors>({});
  const [draft, setDraft] = useState<ResidentDraft>(() => {
    const current = residency
      ? residency.suggestion
      : index === null
        ? null
        : room.residents[index];
    return current ? residentToDraft(current) : emptyResidentDraft();
  });
  const saving = saveManual.isPending || suggest.isPending;

  const change = (patch: Partial<ResidentDraft>) => {
    setErrors({});
    setDraft((d) => ({ ...d, ...patch }));
  };

  const save = async () => {
    const result = draftToResident({
      ...draft,
      // Hobby escrito mas sem carregar em "+": junta-o para não se perder.
      hobbies: addHobby(draft.hobbies, draft.hobbyText),
      // Uma sugestão não precisa de autorização: é o próprio que a confirma.
      consent: draft.consent || !!residency,
    });
    if (result.errors) {
      setErrors(result.errors);
      return;
    }
    const { resident } = result;
    try {
      if (residency) {
        const { consent: _consent, ...suggestion } = resident;
        await suggest.mutateAsync({ roomId: room.id, studentId: residency.studentId, suggestion });
      } else {
        await saveManual.mutateAsync(
          index === null
            ? [...room.residents, resident]
            : room.residents.map((r, i) => (i === index ? resident : r)),
        );
      }
      toast.success(residency ? t('Sugestão guardada') : t('Residente guardado'));
      router.back();
    } catch (error) {
      void dialog.fromError(error, {
        title: t('Não foi possível guardar'),
        onRetry: () => void save(),
      });
    }
  };

  const error = errors.empty ?? errors.consent;
  return (
    <FormScreen
      title={
        residency
          ? t('Sugerir dados')
          : index === null
            ? t('Novo residente')
            : t('Editar residente')
      }
      heading={residency ? residency.studentName : t('Perfil anónimo')}
      description={
        residency
          ? t(
              'Só preenche o que esta pessoa ainda não tem no perfil, e só depois de ela confirmar.',
            )
          : t('Não escreva nomes nem contactos. Preencha só o que souber.')
      }
      footer={
        <Button onPress={() => void save()} disabled={saving} className="h-14 rounded-2xl">
          {saving ? <ButtonSpinner color="white" /> : null}
          <ButtonText>{t('Guardar')}</ButtonText>
        </Button>
      }
    >
      <ResidentForm draft={draft} onChange={change} errors={errors} />
      {residency ? null : (
        <ToggleRow
          label={t('Esta pessoa autorizou mostrar estes dados')}
          description={t('Ficam visíveis no anúncio para qualquer pessoa.')}
          value={draft.consent}
          onChange={(consent) => change({ consent })}
        />
      )}
      {error ? (
        <Text size="sm" accessibilityRole="alert" className="text-error-600">
          {error}
        </Text>
      ) : null}
    </FormScreen>
  );
}

export default function EditResidentScreen() {
  const { roomId, index, studentId } = useLocalSearchParams<{
    roomId: string;
    index?: string;
    studentId?: string;
  }>();
  const roomQuery = useRoom(roomId, { live: true });
  const linkedQuery = useRoomResidencies(roomId);
  const room = roomQuery.data;

  if (!room || (studentId && !linkedQuery.data)) {
    return (
      <DetailLoading queries={[roomQuery, linkedQuery]}>
        <Box className="px-6 pt-24">
          <BookingCardSkeleton />
        </Box>
      </DetailLoading>
    );
  }
  const residency = linkedQuery.data?.find(
    (r) => r.studentId === studentId && r.status === 'pending',
  );
  const position = index === undefined ? null : Number(index);
  if ((studentId && !residency) || (position !== null && !room.residents[position])) {
    return (
      <FormScreen
        title={t('Quem vive na casa')}
        heading={t('Este residente já não está aqui')}
        description={t('Pode ter confirmado, recusado ou saído entretanto.')}
      />
    );
  }
  return <EditForm room={room} index={position} residency={residency} />;
}
