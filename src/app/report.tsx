import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { dialog } from '@/components/dialog';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { FormScreen } from '@/components/navigation/FormScreen';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useReport } from '@/features/safety/hooks';
import { REPORT_REASONS, type ReportReason, type ReportType } from '@/features/safety/schemas';
import { t } from '@/i18n';

const MAX_DETAILS = 500;

/** Denunciar um quarto ou uma pessoa: motivo e texto opcional. */
export default function ReportScreen() {
  const { type, id, title } = useLocalSearchParams<{
    type: ReportType;
    id: string;
    title?: string;
  }>();
  const router = useRouter();
  const toast = useFeedbackToast();
  const report = useReport();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');

  const submit = () => {
    if (!reason || !id) return;
    report.mutate(
      {
        type: type === 'user' ? 'user' : 'room',
        targetId: id,
        reason,
        details: details.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success(t('Denúncia enviada'), t('Obrigado. A nossa equipa vai analisar.'));
          router.back();
        },
        onError: (error) =>
          void dialog.fromError(error, {
            title: t('Não foi possível enviar a denúncia'),
            onRetry: submit,
          }),
      },
    );
  };

  return (
    <FormScreen
      title={t('Denunciar')}
      heading={t('O que se passa?')}
      description={title}
      footer={
        <Button
          onPress={submit}
          disabled={!reason || report.isPending}
          className="h-14 rounded-2xl"
        >
          {report.isPending ? <ButtonSpinner color="white" /> : null}
          <ButtonText>{t('Enviar denúncia')}</ButtonText>
        </Button>
      }
    >
      <VStack className="gap-3">
        {REPORT_REASONS.map((r) => {
          const selected = reason === r.value;
          return (
            <Pressable
              key={r.value}
              onPress={() => setReason(r.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              className={cn(
                'flex-row items-center justify-between rounded-2xl border px-4 py-4',
                selected
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-outline-100 bg-background-0',
              )}
            >
              <Text
                className={cn(
                  'text-typography-700 flex-1',
                  selected && 'text-primary-600 font-body-medium',
                )}
              >
                {r.label}
              </Text>
              {selected ? <Icon as={Check} size="sm" className="text-primary-600" /> : null}
            </Pressable>
          );
        })}
      </VStack>
      <VStack className="gap-1">
        <Input
          size="md"
          className="border-outline-100 bg-background-0 h-28 items-start rounded-lg py-3"
        >
          <InputField
            value={details}
            onChangeText={setDetails}
            placeholder={t('Descreva o problema (opcional)')}
            multiline
            maxLength={MAX_DETAILS}
            textAlignVertical="top"
            className="placeholder:text-typography-400"
          />
        </Input>
        <Text size="xs" className="text-typography-400 self-end">
          {details.length}/{MAX_DETAILS}
        </Text>
      </VStack>
    </FormScreen>
  );
}
