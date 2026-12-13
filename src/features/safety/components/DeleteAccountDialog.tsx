import { useRouter } from 'expo-router';
import { ShieldCheck, TriangleAlert } from 'lucide-react-native';
import { useEffect, useState } from 'react';

import { AppDialog, dialog } from '@/components/dialog';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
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
import { isOfflineError } from '@/lib/errors';
import { afterModalClose } from '@/lib/modal';

const CONFIRM_TEXT = 'APAGAR';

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
      title: 'Não foi possível apagar a conta',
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
        title: 'A apagar conta…',
        message: 'Isto pode demorar alguns segundos. Não feche a app.',
      });
      try {
        await deleteAccount.mutateAsync();
        loading.close();
        router.replace('/');
        void dialog.success({
          title: 'Conta apagada',
          message: 'Os seus dados foram apagados. Obrigado por ter usado a Agyliza.',
        });
      } catch (error) {
        loading.close();
        showError(error);
      }
    });
  };

  const reauthThenDelete = async (reauth: () => Promise<void>) => {
    try {
      await reauth();
      runDelete();
    } catch (error) {
      showError(error);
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
        icon={TriangleAlert}
        title="Apagar conta"
        message="Esta ação é permanente. Vai apagar os seus favoritos, bloqueios, quartos e dados de conta, sem possibilidade de recuperação."
        primary={{
          label: 'Continuar',
          action: 'negative',
          onPress: () => setStep('reauth'),
          disabled: confirmText.trim() !== CONFIRM_TEXT,
        }}
        secondary={{ label: 'Cancelar', onPress: close }}
      >
        <Input size="md" className="border-outline-100 bg-background-0 h-12 rounded-lg">
          <InputField
            value={confirmText}
            onChangeText={setConfirmText}
            placeholder={`Escreva "${CONFIRM_TEXT}" para confirmar`}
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
      tone="danger"
      icon={ShieldCheck}
      title="Confirme a sua identidade"
      message="Por segurança, confirme a sua identidade com a palavra-passe, Google ou Apple antes de apagar."
      primary={
        hasPassword
          ? {
              label: 'Confirmar e apagar conta',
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
              <Button
                onPress={handleReauthGoogle}
                action="secondary"
                variant="outline"
                disabled={busy}
                className="h-auto min-h-14 w-full rounded-2xl py-3"
              >
                {reauthGoogle.isPending ? <ButtonSpinner /> : null}
                <ButtonText className="shrink text-center">Confirmar com Google</ButtonText>
              </Button>
            ) : null}
            {hasApple ? (
              <Button
                onPress={handleReauthApple}
                action="secondary"
                variant="outline"
                disabled={busy}
                className="h-auto min-h-14 w-full rounded-2xl py-3"
              >
                {reauthApple.isPending ? <ButtonSpinner /> : null}
                <ButtonText className="shrink text-center">Confirmar com Apple</ButtonText>
              </Button>
            ) : null}
          </>
        ) : undefined
      }
      secondary={{ label: 'Voltar', onPress: () => setStep('confirm'), disabled: busy }}
    >
      {hasPassword ? (
        <VStack className="gap-2">
          <Text className="text-typography-400 font-body text-sm">Palavra-passe</Text>
          <PasswordInput
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            isVisible={showPassword}
            onToggleVisibility={() => setShowPassword((v) => !v)}
            returnKeyType="done"
            onSubmitEditing={handleReauthPassword}
          />
        </VStack>
      ) : null}

      {!hasPassword && !hasGoogle && !hasApple ? (
        <Text className="text-typography-500 text-center">
          Não foi possível identificar o método de início de sessão. Termine a sessão e entre
          novamente para apagar a conta.
        </Text>
      ) : null}
    </AppDialog>
  );
}
