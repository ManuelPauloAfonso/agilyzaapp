import { useRouter } from 'expo-router';
import { DoorOpen, House } from 'lucide-react-native';
import { dialog } from '@/components/dialog';
import { DetailLoading } from '@/components/feedback/LoadFailedNotice';
import { BookingCardSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { FormScreen } from '@/components/navigation/FormScreen';
import { Box } from '@/components/ui/box';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import type { Residency, RoommateProfile } from '@/features/roommates/api';
import {
  useAnswerResidency,
  useMyResidencies,
  useMyRoommateProfile,
  useRemoveResident,
} from '@/features/roommates/hooks';
import { ResidentCard } from '@/features/rooms/components/ResidentCard';
import type { Resident } from '@/features/rooms/residents';
import { useMyProfile } from '@/features/users/hooks';
import type { UserProfile } from '@/features/users/schemas';
import { t } from '@/i18n';

/** Como o servidor o vai publicar: o meu perfil, completado pela sugestão. */
function preview(
  account: UserProfile | null | undefined,
  mine: RoommateProfile | null | undefined,
  suggestion: Resident | null,
): Resident {
  const student = account?.accountType === 'student' ? account : undefined;
  return {
    key: null,
    gender: mine?.gender ?? suggestion?.gender ?? null,
    age: mine?.age ?? suggestion?.age ?? null,
    occupation: mine?.occupation ?? suggestion?.occupation ?? 'student',
    detail: student?.course?.trim() || suggestion?.detail || null,
    hobbies: student?.hobbies?.length ? student.hobbies : (suggestion?.hobbies ?? []),
    consent: true,
  };
}

function HomeTitle({ residency }: { residency: Residency }) {
  return (
    <HStack className="items-center gap-2">
      <Icon as={House} size="sm" className="text-typography-500" />
      <Text bold className="text-typography-900 flex-1">
        {residency.roomTitle}
      </Text>
    </HStack>
  );
}

/** Estudante: as casas onde vive, e os pedidos por confirmar. */
export default function MyHomeScreen() {
  const router = useRouter();
  const toast = useFeedbackToast();
  const { data: account } = useMyProfile();
  const mineQuery = useMyRoommateProfile();
  const homesQuery = useMyResidencies();
  const answer = useAnswerResidency();
  const leave = useRemoveResident();
  const title = t('A minha casa');

  if (account && account.accountType !== 'student') {
    return <FormScreen title={title} heading={t('Só para contas de estudante')} />;
  }
  if (!homesQuery.data || mineQuery.data === undefined) {
    return (
      <DetailLoading queries={[homesQuery, mineQuery]}>
        <Box className="px-6 pt-24">
          <BookingCardSkeleton />
        </Box>
      </DetailLoading>
    );
  }

  const pending = homesQuery.data.filter((r) => r.status === 'pending');
  const active = homesQuery.data.filter((r) => r.status === 'active');

  const respond = (residency: Residency, accept: boolean) =>
    answer.mutate(
      { id: residency.id, accept },
      {
        onSuccess: () => {
          if (!accept) {
            toast.success(t('Pedido recusado'));
            return;
          }
          toast.success(t('Confirmado'), t('O teu perfil anónimo já aparece no anúncio.'));
          // Sem hábitos, quem procura quarto não vê o match com esta pessoa.
          if (Object.keys(mineQuery.data?.answers ?? {}).length === 0) {
            router.push('/roommate-profile');
          }
        },
        onError: (error) =>
          void dialog.fromError(error, { title: t('Não foi possível guardar a resposta') }),
      },
    );

  const decline = async (residency: Residency) => {
    const r = await dialog.confirm({
      icon: DoorOpen,
      title: t('Recusar o pedido?'),
      message: t('O senhorio não te volta a pedir para esta casa.'),
      confirmLabel: t('Recusar'),
      destructive: true,
    });
    if (r.ok) respond(residency, false);
  };

  const moveOut = async (residency: Residency) => {
    const r = await dialog.confirm({
      icon: DoorOpen,
      title: t('Já não vives aqui?'),
      message: t('O teu perfil sai logo do anúncio.'),
      confirmLabel: t('Sair da casa'),
      destructive: true,
    });
    if (!r.ok) return;
    leave.mutate(residency.id, {
      onSuccess: () => toast.success(t('Saíste da casa')),
      onError: (error) => void dialog.fromError(error, { title: t('Não foi possível sair') }),
    });
  };

  return (
    <FormScreen
      title={title}
      heading={pending.length > 0 ? t('Vives nesta casa?') : t('A minha casa')}
      description={t(
        'O anúncio mostra só este perfil, sem nome, foto nem contacto. Quem procura quarto vê em que temas combina contigo, nunca as tuas respostas.',
      )}
    >
      {pending.map((residency) => {
        const sending = answer.isPending && answer.variables?.id === residency.id;
        return (
          <ResidentCard
            key={residency.id}
            resident={preview(account, mineQuery.data, residency.suggestion)}
            header={
              <>
                <HomeTitle residency={residency} />
                <Text size="sm" className="text-typography-500">
                  {t('{{name}} indicou que vives aqui. Confirma se está certo.', {
                    name: residency.landlordName || t('O senhorio'),
                  })}
                </Text>
              </>
            }
          >
            <Button
              onPress={() => respond(residency, true)}
              disabled={answer.isPending}
              className="h-12 rounded-2xl"
            >
              {sending ? <ButtonSpinner color="white" /> : null}
              <ButtonText>{t('Confirmar e mostrar no anúncio')}</ButtonText>
            </Button>
            <HStack className="justify-center gap-6">
              <Pressable
                onPress={() => router.push('/roommate-profile')}
                accessibilityRole="button"
                className="py-1"
              >
                <Text className="text-primary-600 font-body-medium">{t('Editar dados')}</Text>
              </Pressable>
              <Pressable
                onPress={() => void decline(residency)}
                disabled={answer.isPending}
                accessibilityRole="button"
                className="py-1"
              >
                <Text className="text-error-600 font-body-medium">{t('Recusar')}</Text>
              </Pressable>
            </HStack>
          </ResidentCard>
        );
      })}

      {active.map((residency) => (
        <ResidentCard
          key={residency.id}
          resident={residency.profile ?? preview(account, mineQuery.data, null)}
          header={<HomeTitle residency={residency} />}
        >
          <HStack className="gap-6">
            <Pressable
              onPress={() => router.push('/roommate-profile')}
              accessibilityRole="button"
              className="py-1"
            >
              <Text className="text-primary-600 font-body-medium">{t('Editar dados')}</Text>
            </Pressable>
            <Pressable
              onPress={() => void moveOut(residency)}
              accessibilityRole="button"
              className="py-1"
            >
              <Text className="text-error-600 font-body-medium">{t('Já não vivo aqui')}</Text>
            </Pressable>
          </HStack>
        </ResidentCard>
      ))}

      {pending.length + active.length === 0 ? (
        <SectionCard>
          <Text className="text-typography-700">{t('Ainda não estás em nenhuma casa.')}</Text>
          <Text size="sm" className="text-typography-500">
            {t('Quando um senhorio te indicar como residente, o pedido aparece aqui.')}
          </Text>
        </SectionCard>
      ) : null}
    </FormScreen>
  );
}
