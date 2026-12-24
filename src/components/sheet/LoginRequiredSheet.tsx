import { LogIn } from 'lucide-react-native';
import { AppDialog, DialogButton } from '@/components/dialog';
import { t } from '@/i18n';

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
      title={t('Inicia sessão para continuar')}
      message={reason}
      primary={{ label: t('Entrar'), onPress: onEnter }}
      footer={
        <DialogButton
          label={t('Criar conta')}
          onPress={onRegister}
          action="secondary"
          variant="outline"
        />
      }
      secondary={{ label: t('Agora não'), onPress: onDismiss }}
    />
  );
}
