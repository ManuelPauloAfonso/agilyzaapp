import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { Check, Flag } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';

import { AppDialog, dialog } from '@/components/dialog';
import { Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useReport } from '@/features/safety/hooks';
import { REPORT_REASONS, type ReportReason, type ReportType } from '@/features/safety/schemas';
import { afterModalClose } from '@/lib/modal';

export type ReportTarget = {
  type: ReportType;
  id: string;
  /** Nome/título do alvo mostrado no cabeçalho do diálogo. */
  title: string;
};

const MAX_DETAILS = 500;

/**
 * Diálogo de denúncia: motivos + texto opcional (máx. 500). Passa `target`
 * para abrir e `onClose` para fechar; trata o envio e o toast de sucesso.
 */
export function ReportDialog({
  target,
  onClose,
}: {
  target: ReportTarget | null;
  onClose: () => void;
}) {
  const report = useReport();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');

  // Reinicia o formulário sempre que abre um alvo novo.
  useEffect(() => {
    if (target) {
      setReason(null);
      setDetails('');
    }
  }, [target]);

  const submit = () => {
    if (!target || !reason) return;
    report.mutate(
      {
        type: target.type,
        targetId: target.id,
        reason,
        details: details.trim() || undefined,
      },
      {
        onSuccess: () => {
          onClose();
          // Espera o fecho deste Modal antes de abrir o diálogo seguinte (iOS).
          afterModalClose(() => {
            void dialog.success({
              title: 'Denúncia enviada',
              message: 'Obrigado. A nossa equipa vai analisar e tomar as medidas necessárias.',
            });
          });
        },
        onError: (error) =>
          void dialog.fromError(error, {
            title: 'Não foi possível enviar a denúncia',
            onRetry: submit,
          }),
      },
    );
  };

  return (
    <AppDialog
      visible={!!target}
      onRequestClose={onClose}
      tone="danger"
      icon={Flag}
      title="Denunciar"
      message={target?.title}
      primary={{
        label: 'Enviar denúncia',
        onPress: submit,
        disabled: !reason,
        loading: report.isPending,
      }}
      secondary={{ label: 'Cancelar', onPress: onClose, disabled: report.isPending }}
    >
      <ScrollView
        className="max-h-60"
        contentContainerStyle={{ gap: 2 }}
        showsVerticalScrollIndicator={false}
      >
        {REPORT_REASONS.map((r) => {
          const selected = reason === r.value;
          return (
            <Pressable
              key={r.value}
              onPress={() => setReason(r.value)}
              className={cn(
                'flex-row items-center justify-between rounded-xl px-3 py-3',
                selected && 'bg-primary-50',
              )}
            >
              <Text
                className={cn(
                  'text-typography-700',
                  selected && 'text-primary-600 font-body-medium',
                )}
              >
                {r.label}
              </Text>
              {selected ? <Icon as={Check} size="sm" className="text-primary-600" /> : null}
            </Pressable>
          );
        })}
      </ScrollView>

      <VStack className="gap-1">
        <Input
          size="md"
          className="border-outline-100 bg-background-0 h-24 items-start rounded-lg border py-3"
        >
          <InputField
            value={details}
            onChangeText={setDetails}
            placeholder="Descreva o problema (opcional)"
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
    </AppDialog>
  );
}
