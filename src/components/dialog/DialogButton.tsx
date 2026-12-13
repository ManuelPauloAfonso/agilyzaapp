import type React from 'react';

import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';

type DialogButtonProps = Pick<
  React.ComponentProps<typeof Button>,
  'onPress' | 'action' | 'variant' | 'disabled'
> & {
  label: string;
  loading?: boolean;
};

/**
 * Botão a toda a largura dos diálogos (principal e extras do `footer`).
 *
 * O texto ocupa a largura toda do botão e centra-se com `text-center`, em vez
 * de depender da posição calculada para uma caixa do tamanho do texto: no iOS,
 * dentro do cartão animado, essa posição ficava errada ("OK" à direita).
 * Com o spinner, o conjunto spinner + texto fica centrado pelo botão.
 */
export function DialogButton({ label, loading = false, disabled, ...props }: DialogButtonProps) {
  return (
    <Button
      {...props}
      disabled={disabled || loading}
      className="h-auto min-h-14 self-stretch rounded-2xl py-3"
    >
      {loading ? <ButtonSpinner color={props.variant === 'outline' ? undefined : 'white'} /> : null}
      <ButtonText className={loading ? 'shrink text-center' : 'flex-1 text-center'}>
        {label}
      </ButtonText>
    </Button>
  );
}
