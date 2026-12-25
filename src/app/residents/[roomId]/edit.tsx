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
import { HabitsFields } from '@/features/roommates/components/HabitsFields';
import { type House, useHouse } from '@/features/roommates/house';
import { ResidentForm } from '@/features/rooms/components/ResidentForm';
import {
  draftToResident,
  emptyResidentDraft,
  type ResidentDraft,
  type ResidentErrors,
  residentToDraft,
} from '@/features/rooms/residents';
import { t } from '@/i18n';

/**
 * Perfil manual (novo ou `index`), em dois passos: dados e hábitos. Ou dados
 * sugeridos a um estudante por confirmar, só com o primeiro.
 */
function EditForm({
  house,
  index,
  residency,
}: {
  house: House;
  index: number | null;
  residency?: Residency;
}) {
  const router = useRouter();
  const toast = useFeedbackToast();
  const current = residency
    ? residency.suggestion
    : index === null
      ? null
      : (house.manual[index] ?? null);
  const [habitsStep, setHabitsStep] = useState(false);
  const [errors, setErrors] = useState<ResidentErrors>({});
  const [answers, setAnswers] = useState(() => house.answersOf(current?.key ?? null));
  const [draft, setDraft] = useState<ResidentDraft>(() =>
    current ? residentToDraft(current) : emptyResidentDraft(),
  );

  const change = (patch: Partial<ResidentDraft>) => {
    setErrors({});
    setDraft((d) => ({ ...d, ...patch }));
  };

  const next = async () => {
    const result = draftToResident({
      ...draft,
      // Hobby escrito mas sem carregar em "+": junta-o para não se perder.
      hobbies: addHobby(draft.hobbies, draft.hobbyText),
      // Pede-se no fim. Uma sugestão não precisa: é o próprio que a confirma.
      consent: draft.consent || !habitsStep,
    });
    if (result.errors) {
      setErrors(result.errors);
      return;
    }
    const { resident } = result;
    if (!residency && !habitsStep) {
      setHabitsStep(true);
      return;
    }
    try {
      if (residency) {
        const { consent: _consent, ...suggestion } = resident;
        await house.suggest(residency.studentId, suggestion);
      } else {
        await house.saveManual(index, resident, answers);
      }
      toast.success(residency ? t('Sugestão guardada') : t('Residente guardado'));
      router.back();
    } catch (error) {
      void dialog.fromError(error, {
        title: t('Não foi possível guardar'),
        onRetry: () => void next(),
      });
    }
  };

  const error = errors.empty ?? errors.consent;
  return (
    <FormScreen
      // Cada passo começa no topo.
      key={String(habitsStep)}
      title={
        residency
          ? t('Sugerir dados')
          : t('Passo {{step}} de {{TOTAL_STEPS}}', { step: habitsStep ? 2 : 1, TOTAL_STEPS: 2 })
      }
      heading={
        residency
          ? residency.studentName
          : habitsStep
            ? t('Hábitos (opcional)')
            : t('Perfil anónimo')
      }
      description={
        residency
          ? t(
              'Só preenche o que esta pessoa ainda não tem no perfil, e só depois de ela confirmar.',
            )
          : habitsStep
            ? t('Responda como esta pessoa responderia. As respostas não aparecem no anúncio.')
            : t('Não escreva nomes nem contactos. Preencha só o que souber.')
      }
      onBack={() => (habitsStep ? setHabitsStep(false) : router.back())}
      footer={
        <Button onPress={() => void next()} disabled={house.saving} className="h-14 rounded-2xl">
          {house.saving ? <ButtonSpinner color="white" /> : null}
          <ButtonText>{residency || habitsStep ? t('Guardar') : t('Continuar')}</ButtonText>
        </Button>
      }
    >
      {habitsStep ? (
        <>
          <HabitsFields answers={answers} onChange={setAnswers} />
          <ToggleRow
            label={t('Esta pessoa autorizou mostrar estes dados')}
            description={t(
              'O perfil fica visível no anúncio. Dos hábitos, cada estudante só vê em que temas combina com esta pessoa.',
            )}
            value={draft.consent}
            onChange={(consent) => change({ consent })}
          />
        </>
      ) : (
        <ResidentForm draft={draft} onChange={change} errors={errors} />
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
  const house = useHouse(roomId);

  if (!house.ready || !house.habitsReady) {
    return (
      <DetailLoading queries={house.queries}>
        <Box className="px-6 pt-24">
          <BookingCardSkeleton />
        </Box>
      </DetailLoading>
    );
  }
  const residency = house.linked.find((r) => r.studentId === studentId && r.status === 'pending');
  const position = index === undefined ? null : Number(index);
  if ((studentId && !residency) || (position !== null && !house.manual[position])) {
    return (
      <FormScreen
        title={t('Quem vive na casa')}
        heading={t('Este residente já não está aqui')}
        description={t('Pode ter confirmado, recusado ou saído entretanto.')}
      />
    );
  }
  return <EditForm house={house} index={position} residency={residency} />;
}
