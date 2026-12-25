import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { UserMinus } from 'lucide-react-native';
import { dialog } from '@/components/dialog';
import { DetailLoading } from '@/components/feedback/LoadFailedNotice';
import { BookingCardSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { FormScreen } from '@/components/navigation/FormScreen';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import type { Residency } from '@/features/roommates/api';
import {
  useRemoveResident,
  useRoomResidencies,
  useSaveManualResidents,
} from '@/features/roommates/hooks';
import { ResidentCard } from '@/features/rooms/components/ResidentCard';
import { useRoom } from '@/features/rooms/hooks';
import { MAX_RESIDENTS } from '@/features/rooms/residents';
import { t } from '@/i18n';
import { isFinalError } from '@/lib/errors';

function Action({
  label,
  onPress,
  destructive,
}: {
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" className="py-1">
      <Text className={cn('font-body-medium', destructive ? 'text-error-600' : 'text-primary-600')}>
        {label}
      </Text>
    </Pressable>
  );
}

function LinkedHeader({ residency }: { residency: Residency }) {
  const active = residency.status === 'active';
  return (
    <HStack className="flex-wrap items-center justify-between gap-2">
      <Text bold className="text-typography-900 shrink">
        {residency.studentName}
      </Text>
      <Box className={cn('rounded-lg px-2 py-1', active ? 'bg-success-100' : 'bg-warning-100')}>
        <Text
          size="sm"
          className={cn('font-body-medium', active ? 'text-success-700' : 'text-warning-700')}
        >
          {active ? t('Confirmado') : t('Por confirmar pelo residente')}
        </Text>
      </Box>
    </HStack>
  );
}

/** Estudante com conta: o nome só aparece aqui, nunca no anúncio. */
function LinkedCard({
  residency,
  onSuggest,
  onRemove,
}: {
  residency: Residency;
  onSuggest: () => void;
  onRemove: () => void;
}) {
  const pending = residency.status === 'pending';
  const profile = residency.profile ?? residency.suggestion;
  const header = <LinkedHeader residency={residency} />;
  const actions = (
    <HStack className="gap-6">
      {pending ? <Action label={t('Sugerir dados')} onPress={onSuggest} /> : null}
      <Action label={t('Remover')} destructive onPress={onRemove} />
    </HStack>
  );
  if (!profile) {
    return (
      <SectionCard>
        {header}
        {pending ? (
          <Text size="sm" className="text-typography-500">
            {t('Só aparece no anúncio depois de esta pessoa confirmar na app.')}
          </Text>
        ) : null}
        {actions}
      </SectionCard>
    );
  }
  return (
    <ResidentCard resident={profile} header={header}>
      {pending ? (
        <Text size="sm" className="text-warning-700">
          {t('Informações por confirmar pelo residente. Ainda não aparecem no anúncio.')}
        </Text>
      ) : null}
      {actions}
    </ResidentCard>
  );
}

/** Senhorio: quem vive na casa. Adicionar, completar, editar e remover. */
export default function ResidentsScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const router = useRouter();
  const toast = useFeedbackToast();
  const roomQuery = useRoom(roomId, { live: true });
  const linkedQuery = useRoomResidencies(roomId);
  const saveManual = useSaveManualResidents(roomId);
  const removeLinked = useRemoveResident();
  const room = roomQuery.data;

  if (!room && isFinalError(roomQuery.error)) {
    return (
      <FormScreen
        title={t('Quem vive na casa')}
        heading={t('Quarto não encontrado')}
        description={t('Este quarto pode já não estar disponível.')}
      />
    );
  }
  if (!room || !linkedQuery.data) {
    return (
      <DetailLoading queries={[roomQuery, linkedQuery]}>
        <Box className="px-6 pt-24">
          <BookingCardSkeleton />
        </Box>
      </DetailLoading>
    );
  }

  const linked = linkedQuery.data.filter((r) => r.status !== 'declined');
  const declined = linkedQuery.data.filter((r) => r.status === 'declined');
  const active = linked.filter((r) => r.status === 'active').length;
  const shown = active + room.residents.length;
  const total = linked.length + room.residents.length;

  const remove = async (run: () => Promise<unknown>) => {
    const r = await dialog.confirm({
      icon: UserMinus,
      title: t('Remover residente?'),
      message: t('O perfil sai logo do anúncio.'),
      confirmLabel: t('Remover'),
      destructive: true,
    });
    if (!r.ok) return;
    try {
      await run();
      toast.success(t('Residente removido'));
    } catch (error) {
      void dialog.fromError(error, { title: t('Não foi possível remover') });
    }
  };

  const edit = (params: { index: string } | { studentId: string }) =>
    router.push({ pathname: '/residents/[roomId]/edit', params: { roomId, ...params } });

  return (
    <FormScreen
      title={t('Quem vive na casa')}
      heading={
        shown === 1
          ? t('1 residente no anúncio')
          : t('{{count}} residentes no anúncio', { count: shown })
      }
      description={t('No anúncio os perfis são anónimos. Os nomes só os vê aqui.')}
      footer={
        <Button
          onPress={() => router.push({ pathname: '/residents/[roomId]/add', params: { roomId } })}
          disabled={total >= MAX_RESIDENTS}
          className="h-14 rounded-2xl"
        >
          <ButtonText>{t('Adicionar residente')}</ButtonText>
        </Button>
      }
    >
      {linked.map((residency) => (
        <LinkedCard
          key={residency.id}
          residency={residency}
          onSuggest={() => edit({ studentId: residency.studentId })}
          onRemove={() => void remove(() => removeLinked.mutateAsync(residency.id))}
        />
      ))}

      {room.residents.map((resident, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: são anónimos, sem id
        <ResidentCard key={index} resident={resident}>
          <HStack className="gap-6">
            <Action label={t('Editar')} onPress={() => edit({ index: String(index) })} />
            <Action
              label={t('Remover')}
              destructive
              onPress={() =>
                void remove(() =>
                  saveManual.mutateAsync(room.residents.filter((_, i) => i !== index)),
                )
              }
            />
          </HStack>
        </ResidentCard>
      ))}

      {total === 0 ? (
        <SectionCard>
          <Text className="text-typography-700">{t('Ainda não indicou quem vive na casa.')}</Text>
          <Text size="sm" className="text-typography-500">
            {t('Pode associar um estudante com conta ou criar um perfil manualmente.')}
          </Text>
        </SectionCard>
      ) : null}

      {declined.map((residency) => (
        <Text key={residency.id} size="sm" className="text-typography-500">
          {t('{{name}} recusou aparecer nesta casa.', { name: residency.studentName })}
        </Text>
      ))}
    </FormScreen>
  );
}
