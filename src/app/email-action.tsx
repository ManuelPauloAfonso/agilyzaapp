import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, KeyRound, Link2Off, Mail, MailCheck } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { Box } from '@/components/ui/box';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import {
  FormControl,
  FormControlError,
  FormControlErrorText,
  FormControlLabel,
  FormControlLabelText,
} from '@/components/ui/form-control';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { showAuthError } from '@/features/auth/auth-dialogs';
import { PasswordInput } from '@/features/auth/components/password-input';
import {
  applyEmailAction,
  checkPasswordResetCode,
  confirmNewPassword,
} from '@/features/auth/email-action';
import { type NewPasswordInput, newPasswordSchema } from '@/features/auth/schemas';
import { type EmailActionMode, isEmailActionMode } from '@/features/linking/resolve';
import { t } from '@/i18n';

/**
 * Links de ação dos emails do Firebase (`https://agilyza.pt/app/auth/acao`,
 * reescrito para `/email-action?mode&oobCode`): confirmar email, repor
 * palavra-passe, repor o email antigo e confirmar a mudança de email.
 */
export default function EmailActionScreen() {
  const { mode, oobCode } = useLocalSearchParams<{ mode?: string; oobCode?: string }>();

  if (!isEmailActionMode(mode) || !oobCode) return <InvalidLink />;
  if (mode === 'resetPassword') return <ResetPassword oobCode={oobCode} />;
  return <ApplyAction mode={mode} oobCode={oobCode} />;
}

const SUCCESS: Record<
  Exclude<EmailActionMode, 'resetPassword'>,
  { title: string; message: string }
> = {
  verifyEmail: {
    title: t('Email confirmado'),
    message: t('A sua conta está ativa. Já pode usar a Agilyza.'),
  },
  verifyAndChangeEmail: {
    title: t('Email alterado'),
    message: t('A partir de agora entra na Agilyza com o novo email.'),
  },
  recoverEmail: {
    title: t('Email reposto'),
    message: t(
      'A conta voltou a usar este email. Se não foi você que o mudou, escolha uma nova palavra-passe.',
    ),
  },
};

/** Confirmar email e afins: aplica o código logo ao abrir. */
function ApplyAction({
  mode,
  oobCode,
}: {
  mode: Exclude<EmailActionMode, 'resetPassword'>;
  oobCode: string;
}) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  // Um código só se aplica uma vez: não repetir se o efeito voltar a correr.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    applyEmailAction(mode, oobCode)
      .then(async ({ email }) => {
        router.replace('/');
        await dialog.success({
          icon: MailCheck,
          title: SUCCESS[mode].title,
          message: SUCCESS[mode].message,
          detail: email ? { icon: Mail, text: email } : undefined,
        });
      })
      .catch((error: unknown) => {
        setFailed(true);
        void showAuthError(error, { title: t('Não foi possível confirmar'), hideReset: true });
      });
  }, [mode, oobCode, router]);

  if (failed) return <InvalidLink />;

  return (
    <VStack className="bg-background-0 flex-1 items-center justify-center gap-4 px-8">
      <Spinner size="large" className="text-primary-500" />
      <Text className="text-typography-500 text-center">{t('A confirmar…')}</Text>
    </VStack>
  );
}

/** Repor palavra-passe: valida o link e pede a nova palavra-passe. */
function ResetPassword({ oobCode }: { oobCode: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    let active = true;
    checkPasswordResetCode(oobCode)
      .then((value) => active && setEmail(value))
      .catch((error: unknown) => {
        if (!active) return;
        setFailed(true);
        void showAuthError(error, { title: t('Não foi possível abrir o link'), hideReset: true });
      });
    return () => {
      active = false;
    };
  }, [oobCode]);

  const save = useMutation({
    mutationFn: (password: string) => confirmNewPassword(oobCode, password),
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<NewPasswordInput>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = (data: NewPasswordInput) => {
    save.mutate(data.password, {
      onSuccess: async () => {
        router.replace('/login');
        await dialog.success({
          icon: KeyRound,
          title: t('Palavra-passe alterada'),
          message: t('Já pode entrar com a nova palavra-passe.'),
          detail: email ? { icon: Mail, text: email } : undefined,
        });
      },
      onError: (error) => void showAuthError(error, { title: t('Não foi possível guardar') }),
    });
  };

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (failed) return <InvalidLink />;

  if (!email) {
    return (
      <VStack className="bg-background-0 flex-1 items-center justify-center gap-4 px-8">
        <Spinner size="large" className="text-primary-500" />
        <Text className="text-typography-500 text-center">{t('A abrir o link…')}</Text>
      </VStack>
    );
  }

  return (
    <KeyboardAvoidingView
      className="bg-background-0 flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <VStack className="gap-6 px-8 pt-2 pb-8">
          <HStack className="w-full items-center gap-2">
            <Pressable onPress={goBack} className="-ml-2 p-2">
              <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
            </Pressable>
          </HStack>

          <VStack className="gap-2">
            <Text size="2xl" bold className="text-typography-900">
              {t('Nova palavra-passe')}
            </Text>
            <Text className="text-typography-500">
              {t('Escolha uma nova palavra-passe para')} <Text bold>{email}</Text>.
            </Text>
          </VStack>

          <VStack className="gap-4">
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <FormControl isInvalid={!!errors.password}>
                  <FormControlLabel>
                    <FormControlLabelText className="text-typography-400 font-body text-sm">
                      {t('Nova palavra-passe')}
                    </FormControlLabelText>
                  </FormControlLabel>
                  <PasswordInput
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    placeholder="••••••••"
                    isVisible={showPassword}
                    onToggleVisibility={() => setShowPassword((v) => !v)}
                    returnKeyType="next"
                  />
                  <FormControlError>
                    <FormControlErrorText>{errors.password?.message}</FormControlErrorText>
                  </FormControlError>
                </FormControl>
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <FormControl isInvalid={!!errors.confirmPassword}>
                  <FormControlLabel>
                    <FormControlLabelText className="text-typography-400 font-body text-sm">
                      {t('Confirmar palavra-passe')}
                    </FormControlLabelText>
                  </FormControlLabel>
                  <PasswordInput
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    placeholder="••••••••"
                    isVisible={showPassword}
                    onToggleVisibility={() => setShowPassword((v) => !v)}
                    returnKeyType="go"
                    onSubmitEditing={() => handleSubmit(onSubmit)()}
                  />
                  <FormControlError>
                    <FormControlErrorText>{errors.confirmPassword?.message}</FormControlErrorText>
                  </FormControlError>
                </FormControl>
              )}
            />
          </VStack>

          <Button
            onPress={() => handleSubmit(onSubmit)()}
            disabled={save.isPending}
            className="h-14 rounded-2xl"
          >
            {save.isPending && <ButtonSpinner color="white" />}
            <ButtonText>{t('Guardar palavra-passe')}</ButtonText>
          </Button>
        </VStack>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Link sem código, de outro tipo, expirado ou já usado. */
function InvalidLink() {
  const router = useRouter();
  return (
    <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
      <Box className="bg-primary-50 h-14 w-14 items-center justify-center rounded-full">
        <Icon as={Link2Off} size="xl" className="text-primary-600" />
      </Box>
      <Text bold size="lg" className="text-typography-900 text-center">
        {t('Link inválido')}
      </Text>
      <Text size="sm" className="text-typography-500 text-center">
        {t('Este link expirou ou já foi usado. Peça um novo na app.')}
      </Text>
      <Button onPress={() => router.replace('/')} className="mt-2 h-12 rounded-2xl px-6">
        <ButtonText>{t('Voltar ao início')}</ButtonText>
      </Button>
    </Box>
  );
}
