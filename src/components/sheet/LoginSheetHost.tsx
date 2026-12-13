import { LoginRequiredSheet } from './LoginRequiredSheet';
import { useLoginSheetStore } from './store';

/**
 * Desenha a folha "inicia sessão" a partir do estado global. Montado uma vez no
 * `_layout` raiz, por cima de tudo (incluindo o FAB do quarto).
 */
export function LoginSheetHost() {
  const reason = useLoginSheetStore((s) => s.reason);
  const dismiss = useLoginSheetStore((s) => s.dismiss);

  return (
    <LoginRequiredSheet
      visible={!!reason}
      reason={reason ?? ''}
      onEnter={() => dismiss('enter')}
      onRegister={() => dismiss('register')}
      onDismiss={() => dismiss('dismiss')}
    />
  );
}
