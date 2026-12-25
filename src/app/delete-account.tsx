import { useRouter } from 'expo-router';
import { CircleAlert, UserRoundX } from 'lucide-react-native';
import { useState } from 'react';
import { dialog } from '@/components/dialog';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { FormScreen } from '@/components/navigation/FormScreen';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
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
export default function DeleteAccountScreen() {
  const router = useRouter();
  const toast = useFeedbackToast();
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

  const busy =
    deleteAccount.isPending ||
    reauthPassword.isPending ||
    reauthGoogle.isPending ||
    reauthApple.isPending;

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
   * Depois da reautenticação. Usa promessas (não callbacks do `mutate`) porque o
   * ecrã desmonta quando a sessão termina.
   */
  const runDelete = async () => {
    const loading = dialog.loading({
      title: t('A apagar conta…'),
      message: t('Isto pode demorar alguns segundos. Não feche a app.'),
    });
    try {
      await deleteAccount.mutateAsync();
      loading.close();
      router.replace('/');
      toast.success(t('Conta apagada'), t('Os seus dados foram apagados.'));
    } catch (error) {
      loading.close();
      showError(error);
    }
  };

  const reauthThenDelete = async (reauth: () => Promise<void>) => {
    setReauthError(null);
    try {
      await reauth();
      void runDelete();
    } catch (error) {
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
      <FormScreen
        title={t('Apagar conta')}
        heading={t('Apagar a sua conta?')}
        description={t(
          'Esta ação é permanente. Vai apagar os seus favoritos, bloqueios, quartos e dados de conta, sem possibilidade de recuperação.',
        )}
        footer={
          <Button
            action="negative"
            onPress={() => setStep('reauth')}
            disabled={confirmText.trim() !== CONFIRM_TEXT}
            className="h-14 rounded-2xl"
          >
            <ButtonText>{t('Continuar')}</ButtonText>
          </Button>
        }
      >
        <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
          <InputField
            value={confirmText}
            onChangeText={setConfirmText}
            placeholder={t('Escreva "{{CONFIRM_TEXT}}" para confirmar', { CONFIRM_TEXT })}
            autoCapitalize="characters"
            autoCorrect={false}
            className="placeholder:text-typography-400"
          />
        </Input>
      </FormScreen>
    );
  }

  return (
    <FormScreen
      title={t('Apagar conta')}
      heading={t('Confirme a sua identidade')}
      description={t(
        'Por segurança, precisamos de saber que é mesmo você antes de apagar a conta.',
      )}
      onBack={() => {
        if (busy) return;
        setReauthError(null);
        setStep('confirm');
      }}
      footer={
        hasPassword || hasGoogle || hasApple ? (
          <>
            {hasPassword ? (
              <Button
                action="negative"
                onPress={handleReauthPassword}
                disabled={!password || busy}
                className="h-14 rounded-2xl"
              >
                {reauthPassword.isPending ? <ButtonSpinner color="white" /> : null}
                <ButtonText>{t('Confirmar e apagar conta')}</ButtonText>
              </Button>
            ) : null}
            {hasGoogle ? (
              <Button
                variant="outline"
                onPress={handleReauthGoogle}
                disabled={busy}
                className="h-14 rounded-2xl"
              >
                {reauthGoogle.isPending ? <ButtonSpinner /> : null}
                <ButtonText>{t('Confirmar com Google')}</ButtonText>
              </Button>
            ) : null}
            {hasApple ? (
              <Button
                variant="outline"
                onPress={handleReauthApple}
                disabled={busy}
                className="h-14 rounded-2xl"
              >
                {reauthApple.isPending ? <ButtonSpinner /> : null}
                <ButtonText>{t('Confirmar com Apple')}</ButtonText>
              </Button>
            ) : null}
          </>
        ) : undefined
      }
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
        <Text className="text-typography-500">
          {t(
            'Não foi possível identificar o método de início de sessão. Termine a sessão e entre novamente para apagar a conta.',
          )}
        </Text>
      ) : null}
    </FormScreen>
  );
}
