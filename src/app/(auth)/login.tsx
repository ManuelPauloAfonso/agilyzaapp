import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Check, ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Checkbox, CheckboxIcon, CheckboxIndicator, CheckboxLabel } from '@/components/ui/checkbox';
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
import { showAuthError } from '@/features/auth/auth-dialogs';
import { PasswordInput } from '@/features/auth/components/password-input';
import { SocialAuth } from '@/features/auth/components/social-auth';
import { useLogin } from '@/features/auth/hooks';
import { type LoginInput, loginSchema } from '@/features/auth/schemas';
import { t } from '@/i18n';

export default function LoginScreen() {
  const router = useRouter();
  const login = useLogin();
  const insets = useSafeAreaInsets();

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = (data: LoginInput) => {
    login.mutate(data, {
      onError: (error) => {
        void showAuthError(error, { title: t('Não foi possível entrar') });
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
        <VStack className="items-center gap-10 px-8 pt-2 pb-8">
          <HStack className="w-full items-center">
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              accessibilityRole="button"
              accessibilityLabel={t('Voltar')}
              className="-ml-2 p-2"
            >
              <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
            </Pressable>
          </HStack>

          <Image
            source={require('@/assets/images/agilyza-logo-full.png')}
            style={{ width: 190, height: 67 }}
            contentFit="contain"
          />

          <VStack className="w-full items-start">
            <Text size="2xl" className="text-typography-500">
              {t('Entrar')}
            </Text>
          </VStack>

          <VStack className="w-full gap-4">
            <VStack className="w-full gap-8">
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
                        returnKeyType="next"
                        className="placeholder:text-typography-400"
                      />
                    </Input>
                    <FormControlError>
                      <FormControlErrorText>{errors.email?.message}</FormControlErrorText>
                    </FormControlError>
                  </FormControl>
                )}
              />

              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <FormControl isInvalid={!!errors.password}>
                    <FormControlLabel>
                      <FormControlLabelText className="text-typography-400 font-body text-sm">
                        {t('Palavra-passe')}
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
                      <FormControlErrorText>{errors.password?.message}</FormControlErrorText>
                    </FormControlError>
                  </FormControl>
                )}
              />
            </VStack>

            <Button
              onPress={() => handleSubmit(onSubmit)()}
              disabled={login.isPending}
              className="h-14 rounded-2xl"
            >
              {login.isPending && <ButtonSpinner color="white" />}
              <ButtonText>{t('Entrar')}</ButtonText>
            </Button>

            <HStack className="w-full items-center justify-between gap-3">
              <Checkbox value="remember-me" isChecked={rememberMe} onChange={setRememberMe}>
                <CheckboxIndicator>
                  <CheckboxIcon as={Check} />
                </CheckboxIndicator>
                <CheckboxLabel className="text-typography-500">{t('Lembrar-me')}</CheckboxLabel>
              </Checkbox>

              <Pressable
                onPress={() => router.push('/forgot-password')}
                className="shrink items-end"
              >
                <Text className="text-primary-600 text-right">
                  {t('Esqueceu-se da palavra-passe?')}
                </Text>
              </Pressable>
            </HStack>

            <SocialAuth />

            <HStack className="items-center justify-center">
              <Text className="text-typography-500">{t('Não tem conta?')} </Text>
              <Pressable onPress={() => router.push('/register')}>
                <Text className="text-primary-600 font-body-bold">{t('Criar conta')}</Text>
              </Pressable>
            </HStack>
          </VStack>
        </VStack>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
