import { useMutation } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { Mail, MailCheck, MailWarning } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { AppState, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { Box } from '@/components/ui/box';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { showAuthError } from '@/features/auth/auth-dialogs';
import { isGmail, resendWaitSeconds } from '@/features/auth/email-confirmation';
import {
  checkEmailConfirmed,
  confirmWithGoogle,
  sendConfirmationEmail,
} from '@/features/auth/email-verification';
import { useAuthUser, useSignOut } from '@/features/auth/hooks';
import { useAuthStore } from '@/features/auth/store';
import { t } from '@/i18n';

const CHECK_EVERY_MS = 5_000;

/**
 * Obrigatório para quem cria conta com palavra-passe: sem confirmar o email não
 * se usa a app. Quando a conta fica confirmada, o `AuthFlowHandler` (`_layout`)
 * sai daqui e retoma a ação pendente.
 */
export default function VerifyEmailScreen() {
  const insets = useSafeAreaInsets();
  const toast = useFeedbackToast();
  const { user, loading } = useAuthUser();
  const signOut = useSignOut();
  const wait = useResendWait(user?.uid);

  const check = useMutation({ mutationFn: checkEmailConfirmed });
  const google = useMutation({ mutationFn: confirmWithGoogle });
  const resend = useMutation({
    mutationFn: async () => (user ? sendConfirmationEmail(user) : false),
  });

  // Ao voltar do email para a app, e de vez em quando (o link pode ser aberto no
  // computador): verifica sozinho, sem avisos se ainda não.
  useEffect(() => {
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void checkEmailConfirmed().catch(() => {});
    }, CHECK_EVERY_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void checkEmailConfirmed().catch(() => {});
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  if (!loading && !user) return <Redirect href="/(auth)/login" />;

  const busy = check.isPending || google.isPending || resend.isPending || signOut.isPending;

  const onCheck = () =>
    check.mutate(undefined, {
      onSuccess: (confirmed) => {
        if (confirmed) return;
        void dialog.warning({
          icon: MailWarning,
          title: t('Email ainda não confirmado'),
          message: t('Abra o link que lhe enviámos e volte aqui. Veja também na pasta de spam.'),
          detail: user?.email ? { icon: Mail, text: user.email } : undefined,
          primaryLabel: t('Entendi'),
        });
      },
      onError: (error) =>
        void showAuthError(error, {
          title: t('Não foi possível verificar o email'),
          hideReset: true,
        }),
    });

  const onGoogle = () =>
    google.mutate(undefined, {
      onError: (error) =>
        void showAuthError(error, { title: t('Não foi possível confirmar'), hideReset: true }),
    });

  const onResend = () =>
    resend.mutate(undefined, {
      onSuccess: (sent) => {
        if (sent) toast.success(t('Email enviado'));
      },
      onError: (error) =>
        void showAuthError(error, { title: t('Não foi possível enviar o email'), hideReset: true }),
    });

  return (
    <ScrollView
      className="bg-background-0 flex-1"
      contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      bounces={false}
    >
      <VStack className="gap-6 px-8 pt-8 pb-8">
        <Box className="bg-primary-50 h-20 w-20 items-center justify-center rounded-full">
          <Icon as={MailCheck} size="xl" className="text-primary-500" />
        </Box>

        <VStack className="gap-2">
          <Text size="2xl" bold className="text-typography-900">
            {t('Confirme o seu email')}
          </Text>
          <Text className="text-typography-500">
            {t('Para usar a sua conta, abra o link que enviámos para:')}
          </Text>
        </VStack>

        <HStack className="border-outline-100 bg-background-50 items-center gap-2 rounded-lg border px-4 py-3">
          <Icon as={Mail} size="md" className="text-typography-400" />
          <Text bold className="text-typography-900 shrink">
            {user?.email ?? ''}
          </Text>
        </HStack>

        <Text size="sm" className="text-typography-400">
          {t(
            'Chega em poucos minutos. Se não o vir, procure "Agilyza" no spam e marque como "Não é spam".',
          )}
        </Text>

        <VStack className="gap-3">
          <Button onPress={onCheck} disabled={busy} className="h-14 rounded-2xl">
            {check.isPending && <ButtonSpinner color="white" />}
            <ButtonText>{t('Já confirmei')}</ButtonText>
          </Button>

          {Platform.OS !== 'web' && isGmail(user?.email) && (
            <Button
              onPress={onGoogle}
              disabled={busy}
              action="secondary"
              variant="outline"
              className="h-14 rounded-2xl"
            >
              {google.isPending && <ButtonSpinner />}
              <ButtonText>{t('Confirmar com Google')}</ButtonText>
            </Button>
          )}

          <Button
            onPress={onResend}
            disabled={busy || wait > 0}
            action="secondary"
            variant="outline"
            className="h-14 rounded-2xl disabled:opacity-40"
          >
            {resend.isPending && <ButtonSpinner />}
            <ButtonText>
              {wait > 0 ? t('Reenviar email ({{wait}} s)', { wait }) : t('Reenviar email')}
            </ButtonText>
          </Button>
        </VStack>

        <Pressable
          onPress={() => signOut.mutate()}
          disabled={busy}
          accessibilityRole="button"
          className="items-center py-2"
        >
          <Text className="text-typography-500">{t('Usar outro email ou sair')}</Text>
        </Pressable>
      </VStack>
    </ScrollView>
  );
}

/** Contagem decrescente desde o último envio para esta conta. */
function useResendWait(uid: string | undefined): number {
  const sent = useAuthStore((s) => s.verificationSent);
  const sentAt = sent && sent.uid === uid ? sent.at : null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (sentAt === null) return;
    setNow(Date.now());
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (resendWaitSeconds(sentAt, current) === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [sentAt]);

  return resendWaitSeconds(sentAt, now);
}
