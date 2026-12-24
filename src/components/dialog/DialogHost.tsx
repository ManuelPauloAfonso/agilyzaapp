import { useEffect, useState } from 'react';
import { Input, InputField } from '@/components/ui/input';
import { t } from '@/i18n';

import { AppDialog } from './AppDialog';
import { useDialogStore } from './store';

/**
 * Desenha o diálogo atual da fila (`dialog.*`). Montado uma vez no `_layout`
 * raiz; usa um único Modal para todos os diálogos.
 */
export function DialogHost() {
  const current = useDialogStore((s) => s.queue[0]);
  const close = useDialogStore((s) => s.close);
  const [text, setText] = useState('');

  // biome-ignore lint/correctness/useExhaustiveDependencies: limpa o campo a cada diálogo novo.
  useEffect(() => {
    setText('');
  }, [current?.id]);

  const finish = (action: 'primary' | 'secondary' | 'dismiss') => {
    if (!current) return;
    close(current.id, { action, text: text.trim() });
  };

  return (
    <AppDialog
      visible={!!current}
      animationKey={current?.id}
      onRequestClose={() => {
        if (current?.dismissible) finish('dismiss');
      }}
      tone={current?.tone}
      icon={current?.icon}
      busy={current?.kind === 'loading'}
      progress={current?.kind === 'loading' ? current.progress : null}
      title={current?.title ?? ''}
      message={current?.message}
      detail={current?.detail}
      primary={
        current?.primary
          ? {
              label: current.primary.label,
              action: current.primary.destructive ? 'negative' : 'primary',
              onPress: () => finish('primary'),
            }
          : undefined
      }
      secondary={
        current?.secondary
          ? { label: current.secondary.label, onPress: () => finish('secondary') }
          : undefined
      }
    >
      {current?.input ? (
        <Input
          size="md"
          className="border-outline-100 bg-background-0 h-24 items-start rounded-lg border py-3"
        >
          <InputField
            value={text}
            onChangeText={setText}
            placeholder={current.input.placeholder ?? t('Escreva aqui...')}
            multiline
            textAlignVertical="top"
            className="placeholder:text-typography-400"
          />
        </Input>
      ) : null}
    </AppDialog>
  );
}
