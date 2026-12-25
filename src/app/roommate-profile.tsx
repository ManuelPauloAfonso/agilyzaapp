import { useRouter } from 'expo-router';
import { useState } from 'react';
import { dialog } from '@/components/dialog';
import { DetailLoading } from '@/components/feedback/LoadFailedNotice';
import { BookingCardSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { FormScreen } from '@/components/navigation/FormScreen';
import { Box } from '@/components/ui/box';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { addHobby } from '@/features/hobbies/hobbies';
import type { RoommateProfile } from '@/features/roommates/api';
import { useMyRoommateProfile, useSaveRoommateProfile } from '@/features/roommates/hooks';
import { QUESTION_GROUPS, QUESTIONS } from '@/features/roommates/questions';
import { ResidentForm } from '@/features/rooms/components/ResidentForm';
import { ChoiceChips } from '@/features/rooms/publish/components/chips';
import {
  draftToResident,
  emptyResidentDraft,
  type ResidentDraft,
  type ResidentErrors,
} from '@/features/rooms/residents';
import { useMyProfile } from '@/features/users/hooks';
import type { StudentProfile } from '@/features/users/schemas';
import { t } from '@/i18n';

const STEPS = 1 + QUESTION_GROUPS.length;

function RoommateForm({
  account,
  saved,
}: {
  account: StudentProfile;
  saved: RoommateProfile | null;
}) {
  const router = useRouter();
  const toast = useFeedbackToast();
  const save = useSaveRoommateProfile();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(saved?.answers ?? {});
  const [errors, setErrors] = useState<ResidentErrors>({});
  const [draft, setDraft] = useState<ResidentDraft>({
    ...emptyResidentDraft(),
    gender: saved?.gender ?? null,
    age: saved?.age != null ? String(saved.age) : '',
    occupation: saved?.occupation ?? 'student',
    hobbies: account.hobbies ?? [],
    consent: true,
  });
  const group = step > 0 ? QUESTION_GROUPS[step - 1] : undefined;
  const last = step === STEPS - 1;

  const next = async () => {
    const { resident, errors: found } = draftToResident({
      ...draft,
      hobbies: addHobby(draft.hobbies, draft.hobbyText),
    });
    if (!resident) {
      setErrors(found);
      setStep(0);
      return;
    }
    if (!last) {
      setStep(step + 1);
      return;
    }
    try {
      await save.mutateAsync({
        profile: {
          gender: resident.gender,
          age: resident.age,
          occupation: resident.occupation === 'working_student' ? 'working_student' : 'student',
          answers,
        },
        hobbies: resident.hobbies,
      });
      toast.success(t('Perfil guardado'));
      router.back();
    } catch (error) {
      void dialog.fromError(error, {
        title: t('Não foi possível guardar'),
        onRetry: () => void next(),
      });
    }
  };

  return (
    <FormScreen
      // Cada passo começa no topo.
      key={step}
      title={t('Passo {{step}} de {{TOTAL_STEPS}}', { step: step + 1, TOTAL_STEPS: STEPS })}
      heading={group ? group.title : t('Sobre ti')}
      description={
        group
          ? t('As respostas são privadas: só servem para comparar hábitos.')
          : t('Se viveres numa casa da Agyliza, é isto que o anúncio mostra, sem o teu nome.')
      }
      onBack={() => (step > 0 ? setStep(step - 1) : router.back())}
      footer={
        <Button onPress={() => void next()} disabled={save.isPending} className="h-14 rounded-2xl">
          {save.isPending ? <ButtonSpinner color="white" /> : null}
          <ButtonText>{last ? t('Guardar') : t('Continuar')}</ButtonText>
        </Button>
      }
    >
      {group ? (
        group.keys.map((key) => (
          <VStack key={key} className="gap-3">
            <Text className="text-typography-900 font-body-medium">{QUESTIONS[key].question}</Text>
            <ChoiceChips
              options={QUESTIONS[key].options.map((label, i) => ({ key: String(i), label }))}
              value={answers[key] === undefined ? '' : String(answers[key])}
              onChange={(value) => setAnswers((a) => ({ ...a, [key]: Number(value) }))}
            />
          </VStack>
        ))
      ) : (
        <ResidentForm
          student
          draft={draft}
          errors={errors}
          onChange={(patch) => {
            setErrors({});
            setDraft((d) => ({ ...d, ...patch }));
          }}
        />
      )}
    </FormScreen>
  );
}

/** Estudante: perfil anónimo e questionário de hábitos. */
export default function RoommateProfileScreen() {
  const accountQuery = useMyProfile();
  const mineQuery = useMyRoommateProfile();
  const account = accountQuery.data;

  if (account && account.accountType !== 'student') {
    return <FormScreen title={t('Colegas de casa')} heading={t('Só para contas de estudante')} />;
  }
  // Só com o que veio agora do servidor: guardar por cima de uma cópia antiga apagava
  // o que entretanto mudou.
  if (!account || mineQuery.data === undefined || !mineQuery.isFetchedAfterMount) {
    return (
      <DetailLoading queries={[accountQuery, mineQuery]}>
        <Box className="px-6 pt-24">
          <BookingCardSkeleton />
        </Box>
      </DetailLoading>
    );
  }
  return <RoommateForm account={account} saved={mineQuery.data} />;
}
