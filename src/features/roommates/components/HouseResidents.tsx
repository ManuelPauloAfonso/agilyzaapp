import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { useRouter } from 'expo-router';
import { UserMinus } from 'lucide-react-native';
import { dialog } from '@/components/dialog';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import { ResidentCard } from '@/features/rooms/components/ResidentCard';
import { t } from '@/i18n';

import type { Residency } from '../api';
import type { House } from '../house';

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
  isNew,
  onSuggest,
  onRemove,
}: {
  residency: Residency;
  isNew: boolean;
  onSuggest: () => void;
  onRemove: () => void;
}) {
  const pending = residency.status === 'pending';
  const profile = residency.profile ?? residency.suggestion;
  const header = <LinkedHeader residency={residency} />;
  const actions = (
    <HStack className="gap-6">
      {pending && !isNew ? <Action label={t('Sugerir dados')} onPress={onSuggest} /> : null}
      <Action label={t('Remover')} destructive onPress={onRemove} />
    </HStack>
  );
  if (!profile) {
    return (
      <SectionCard>
        {header}
        {pending ? (
          <Text size="sm" className="text-typography-500">
            {isNew
              ? t('Recebe o pedido para confirmar quando publicar o quarto.')
              : t('Só aparece no anúncio depois de esta pessoa confirmar na app.')}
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

/** Senhorio: a lista de quem vive na casa. No ecrã próprio e no formulário de publicar. */
export function HouseResidents({ roomId, house }: { roomId: string; house: House }) {
  const router = useRouter();
  const toast = useFeedbackToast();
  const linked = house.linked.filter((r) => r.status !== 'declined');
  const declined = house.linked.filter((r) => r.status === 'declined');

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
    <>
      {linked.map((residency) => (
        <LinkedCard
          key={residency.id}
          residency={residency}
          isNew={house.isNew}
          onSuggest={() => edit({ studentId: residency.studentId })}
          onRemove={() => void remove(() => house.removeLinked(residency))}
        />
      ))}

      {house.manual.map((resident, index) => (
        <ResidentCard key={resident.key ?? index} resident={resident}>
          <HStack className="gap-6">
            <Action label={t('Editar')} onPress={() => edit({ index: String(index) })} />
            <Action
              label={t('Remover')}
              destructive
              onPress={() => void remove(() => house.removeManual(index))}
            />
          </HStack>
        </ResidentCard>
      ))}

      {linked.length + house.manual.length === 0 ? (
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
    </>
  );
}

/** Quantas pessoas contam para o limite. */
export const houseSize = (house: House): number =>
  house.manual.length + house.linked.filter((r) => r.status !== 'declined').length;
