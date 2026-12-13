import { LogIn } from 'lucide-react-native';

import { AppDialog } from '@/components/dialog';
import { Button, ButtonText } from '@/components/ui/button';

/**
 * Modal centrado "Inicia sessão para continuar" (modo convidado): motivo +
 * "Entrar" + "Criar conta" + "Agora não". Usa o `AppDialog` (o mesmo cartão
 * centrado e a mesma animação scale+fade dos diálogos "Pedido enviado").
 */
export function LoginRequiredSheet({
  visible,
  reason,
  onEnter,
  onRegister,
  onDismiss,
}: {
  visible: boolean;
  reason: string;
  onEnter: () => void;
  onRegister: () => void;
  onDismiss: () => void;
}) {
  return (
    <AppDialog
      visible={visible}
      onRequestClose={onDismiss}
      tone="info"
      icon={LogIn}
      title="Inicia sessão para continuar"
      message={reason}
      primary={{ label: 'Entrar', onPress: onEnter }}
      footer={
        <Button
          onPress={onRegister}
          action="secondary"
          variant="outline"
          className="h-auto min-h-14 w-full rounded-2xl py-3"
        >
          <ButtonText className="shrink text-center">Criar conta</ButtonText>
        </Button>
      }
      secondary={{ label: 'Agora não', onPress: onDismiss }}
    />
  );
}
