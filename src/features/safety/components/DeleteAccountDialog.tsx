import { useRouter } from 'expo-router';
import { CircleAlert, LockKeyhole, ShieldCheck, Trash2, UserRoundX } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { AppDialog, DialogButton, dialog } from '@/components/dialog';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { PasswordInput } from '@/features/auth/components/password-input';
import { authErrorMessage } from '@/features/auth/errors';
import { useAuthUser } from '@/features/auth/hooks';
import {
  useDeleteAccount,
  useReauthenticateApple,
  useReauthenticateGoogle,
  useReauthenticatePassword,
} from '@/features/safety/hooks';
import { t } from '@/i18n';
import { isOfflineError, OFFLINE_DIALOG_MESSAGE } from '@/lib/errors';
import { afterModalClose } from '@/lib/modal';

const CONFIRM_TEXT = t('APAGAR');

/** Texto do erro de reautenticação; `null` se o utilizador só cancelou. */
function reauthErrorText(error: unknown): string | null {
  if (isOfflineError(error)) return OFFLINE_DIALOG_MESSAGE;
  const code = (error as { code?: string } | null)?.code;
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return t('Palavra-passe incorreta. Tente de novo.');
  }
  const message = authErrorMessage(error);
  return message.endsWith('cancelado') ? null : message;
}

/**
 * Fluxo de apagar conta: confirmação a escrever "APAGAR" e reautenticação
 * (palavra-passe, Google ou Apple). No fim apaga tudo e volta para a Home.
 */
export function DeleteAccountDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { user } = useAuthUser();
  const deleteAccount = useDeleteAccount();
  const reauthPassword = useReauthenticatePassword();
  const reauthGoogle = useReauthenticateGoogle();
  const reauthApple = useReauthenticateApple();

  const [step, setStep] = useState<'confirm' | 'reauth'>('confirm');
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [reauthError, setReauthError] = useState<string | null>(null);

  const providerIds = user?.providerData?.map((p) => p.providerId) ?? [];
  const hasPassword = providerIds.includes('password');
  const hasGoogle = providerIds.includes('google.com');
  const hasApple = providerIds.includes('apple.com');

  // Reinicia ao abrir.
  useEffect(() => {
    if (open) {
      setStep('confirm');
      setConfirmText('');
      setPassword('');
      setShowPassword(false);
      setReauthError(null);
    }
  }, [open]);

  const busy =
    deleteAccount.isPending ||
    reauthPassword.isPending ||
    reauthGoogle.isPending ||
    reauthApple.isPending;

  const close = () => {
    if (busy) return;
    onClose();
  };

  const showError = (error: unknown) => {
    if (isOfflineError(error)) {
      void dialog.offline();
      return;
    }
    void dialog.error({
      icon: UserRoundX,
      title: t('Não foi possível apagar a conta'),
      message: authErrorMessage(error),
    });
  };

  /**
   * Depois da reautenticação: fecha este diálogo e mostra o "A apagar conta…"
   * bloqueante. Usa promessas (não callbacks do `mutate`) porque o ecrã pode
   * desmontar quando a sessão termina.
   */
  const runDelete = () => {
    onClose();
    // Espera o fecho deste Modal antes de abrir o diálogo de carregamento (iOS).
    afterModalClose(async () => {
      const loading = dialog.loading({
        title: t('A apagar conta…'),
        message: t('Isto pode demorar alguns segundos. Não feche a app.'),
      });
      try {
        await deleteAccount.mutateAsync();
        loading.close();
        router.replace('/');
        void dialog.success({
          title: t('Conta apagada'),
          message: t('Os seus dados foram apagados. Obrigado por ter usado a Agyliza.'),
        });
      } catch (error) {
        loading.close();
        showError(error);
      }
    });
  };

  const reauthThenDelete = async (reauth: () => Promise<void>) => {
    setReauthError(null);
    try {
      await reauth();
      runDelete();
    } catch (error) {
      // No próprio diálogo: no iOS não se abre outro Modal por cima deste.
      setReauthError(reauthErrorText(error));
    }
  };

  const handleReauthPassword = () => {
    if (!password) return;
    void reauthThenDelete(() => reauthPassword.mutateAsync(password));
  };

  const handleReauthGoogle = () => {
    void reauthThenDelete(() => reauthGoogle.mutateAsync());
  };

  const handleReauthApple = () => {
    void reauthThenDelete(() => reauthApple.mutateAsync());
  };

  if (step === 'confirm') {
    return (
      <AppDialog
        visible={open}
        onRequestClose={close}
        tone="danger"
        icon={Trash2}
        title={t('Apagar conta')}
        message={t(
          'Esta ação é permanente. Vai apagar os seus favoritos, bloqueios, quartos e dados de conta, sem possibilidade de recuperação.',
        )}
        primary={{
          label: t('Continuar'),
          action: 'negative',
          onPress: () => setStep('reauth'),
          disabled: confirmText.trim() !== CONFIRM_TEXT,
        }}
        secondary={{ label: t('Cancelar'), onPress: close }}
      >
        <Input size="md" className="border-outline-100 bg-background-0 h-12 rounded-lg">
          <InputField
            value={confirmText}
            onChangeText={setConfirmText}
            placeholder={t('Escreva "{{CONFIRM_TEXT}}" para confirmar', { CONFIRM_TEXT })}
            autoCapitalize="characters"
            autoCorrect={false}
            className="placeholder:text-typography-400"
          />
        </Input>
      </AppDialog>
    );
  }

  return (
    <AppDialog
      visible={open}
      onRequestClose={close}
      tone="warning"
      icon={hasPassword ? LockKeyhole : ShieldCheck}
      title={t('Confirme a sua identidade')}
      message={t('Por segurança, precisamos de saber que é mesmo você antes de apagar a conta.')}
      primary={
        hasPassword
          ? {
              label: t('Confirmar e apagar conta'),
              action: 'negative',
              onPress: handleReauthPassword,
              disabled: !password || busy,
              loading: reauthPassword.isPending,
            }
          : undefined
      }
      footer={
        hasGoogle || hasApple ? (
          <>
            {hasGoogle ? (
              <DialogButton
                label={t('Confirmar com Google')}
                onPress={handleReauthGoogle}
                action="secondary"
                variant="outline"
                disabled={busy}
                loading={reauthGoogle.isPending}
              />
            ) : null}
            {hasApple ? (
              <DialogButton
                label={t('Confirmar com Apple')}
                onPress={handleReauthApple}
                action="secondary"
                variant="outline"
                disabled={busy}
                loading={reauthApple.isPending}
              />
            ) : null}
          </>
        ) : undefined
      }
      secondary={{
        label: t('Voltar'),
        onPress: () => {
          setReauthError(null);
          setStep('confirm');
        },
        disabled: busy,
      }}
    >
      {hasPassword ? (
        <VStack className="gap-2">
          <Text className="text-typography-400 font-body text-sm">{t('Palavra-passe')}</Text>
          <PasswordInput
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              setReauthError(null);
            }}
            placeholder="••••••••"
            isVisible={showPassword}
            onToggleVisibility={() => setShowPassword((v) => !v)}
            returnKeyType="done"
            onSubmitEditing={handleReauthPassword}
          />
        </VStack>
      ) : null}

      {reauthError ? (
        <HStack className="bg-error-0 items-center gap-2 rounded-xl px-3 py-3">
          <Icon as={CircleAlert} size="sm" className="text-error-600" />
          <Text
            size="sm"
            accessibilityRole="alert"
            className="text-error-600 font-body-medium flex-1"
          >
            {reauthError}
          </Text>
        </HStack>
      ) : null}

      {!hasPassword && !hasGoogle && !hasApple ? (
        <Text className="text-typography-500 text-center">
          {t(
            'Não foi possível identificar o método de início de sessão. Termine a sessão e entre novamente para apagar a conta.',
          )}
        </Text>
      ) : null}
    </AppDialog>
  );
}
