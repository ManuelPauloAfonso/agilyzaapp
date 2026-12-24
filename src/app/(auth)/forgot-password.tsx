import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';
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
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { showAuthError, showResetEmailSent } from '@/features/auth/auth-dialogs';
import { useResetPassword } from '@/features/auth/hooks';
import { t } from '@/i18n';

const forgotPasswordSchema = z.object({
  email: z.string().email(t('Introduza um email válido')),
});
type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reset = useResetPassword();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = (data: ForgotPasswordInput) => {
    const showSent = async () => {
      const backToLogin = await showResetEmailSent(data.email, () => onSubmit(data));
      if (!backToLogin) return;
      if (router.canGoBack()) router.back();
      else router.replace('/login');
    };

    reset.mutate(data.email, {
      onSuccess: () => void showSent(),
      onError: (error) => {
        // Não revela se o email tem conta: mostra o mesmo aviso nos dois casos.
        if ((error as { code?: string }).code === 'auth/user-not-found') void showSent();
        else void showAuthError(error, { title: t('Não foi possível enviar'), hideReset: true });
      },
    });
  };

  return (
    <KeyboardAvoidingView
      className="bg-background-0 flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        bounces={false}
      >
        <VStack className="gap-6 px-8 pt-2 pb-8">
          <HStack className="w-full items-center gap-2">
            <Pressable onPress={() => router.back()} className="-ml-2 p-2">
              <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
            </Pressable>
          </HStack>

          <VStack className="gap-2">
            <Text size="2xl" bold className="text-typography-900">
              {t('Recuperar palavra-passe')}
            </Text>
            <Text className="text-typography-500">
              {t('Indique o seu email e enviaremos um link para repor a palavra-passe.')}
            </Text>
          </VStack>

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormControl isInvalid={!!errors.email}>
                <FormControlLabel>
                  <FormControlLabelText className="text-typography-400 font-body text-sm">
                    Email
                  </FormControlLabelText>
                </FormControlLabel>
                <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
                  <InputField
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    placeholder={t('ex: nome@email.pt')}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    returnKeyType="send"
                    onSubmitEditing={() => handleSubmit(onSubmit)()}
                    className="placeholder:text-typography-400"
                  />
                </Input>
                <FormControlError>
                  <FormControlErrorText>{errors.email?.message}</FormControlErrorText>
                </FormControlError>
              </FormControl>
            )}
          />

          <Button
            onPress={() => handleSubmit(onSubmit)()}
            disabled={reset.isPending}
            className="h-14 rounded-2xl"
          >
            {reset.isPending && <ButtonSpinner color="white" />}
            <ButtonText>{t('Enviar email de recuperação')}</ButtonText>
          </Button>
        </VStack>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
