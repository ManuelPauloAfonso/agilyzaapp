import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import {
  Building2,
  Check,
  ChevronLeft,
  Globe,
  GraduationCap,
  Home,
  MapPin,
  User,
} from 'lucide-react-native';
import { useState } from 'react';
import { Controller, type Resolver, useForm, useWatch } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Checkbox, CheckboxIcon, CheckboxIndicator } from '@/components/ui/checkbox';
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
import { SelectableCard } from '@/features/auth/components/selectable-card';
import { SocialAuth } from '@/features/auth/components/social-auth';
import { useRegister } from '@/features/auth/hooks';
import {
  type AccountType,
  type RegisterFormValues,
  type RegisterInput,
  registerSchema,
} from '@/features/auth/schemas';
import { CompanyHint } from '@/features/users/components/CompanyHint';
import { t } from '@/i18n';
import { openLegal } from '@/lib/legal';

export default function RegisterScreen() {
  const router = useRouter();
  const register = useRegister();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema) as unknown as Resolver<RegisterFormValues>,
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = form;

  const accountType = useWatch({ control, name: 'accountType' });
  const studentType = useWatch({ control, name: 'studentType' });
  const landlordType = useWatch({ control, name: 'landlordType' });
  const companyName = useWatch({ control, name: 'companyName' });

  const accountLabel = accountType === 'student' ? t('Estudante') : t('Senhorio');
  const subtypeLabel =
    accountType === 'student'
      ? studentType === 'international'
        ? t('Internacional')
        : t('Nacional')
      : landlordType === 'property_manager'
        ? t('Gestor de imóveis')
        : t('Em nome individual');

  const selectAccountType = (type: AccountType) => {
    form.setValue('accountType', type);
    if (type === 'student') {
      form.setValue('landlordType', undefined);
      form.setValue('companyName', undefined);
      form.setValue('nif', undefined);
    } else {
      form.setValue('studentType', undefined);
      form.setValue('country', undefined);
    }
  };

  // mutateAsync: se o perfil falhar depois de a conta existir, este ecrã dá
  // lugar ao account-type e os callbacks do `mutate` não chegavam a correr.
  const onSubmit = async (data: RegisterFormValues) => {
    try {
      await register.mutateAsync(data as unknown as RegisterInput);
    } catch (error) {
      void showAuthError(error, { title: t('Não foi possível criar a conta') });
    }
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
            <Pressable
              onPress={step > 1 ? () => setStep((s) => s - 1) : () => router.back()}
              className="-ml-2 p-2"
            >
              <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
            </Pressable>
            <Text className="text-typography-500 text-sm">
              {t('Passo {{step}} de 3', { step })}
            </Text>
          </HStack>

          {step === 1 && (
            <VStack className="gap-6">
              <VStack className="gap-2">
                <Text size="2xl" bold className="text-typography-900">
                  {t('Quem és?')}
                </Text>
                <Text className="text-typography-500">
                  {t('Escolhe o teu perfil para personalizarmos a tua conta.')}
                </Text>
              </VStack>

              <SelectableCard
                selected={accountType === 'student'}
                onPress={() => selectAccountType('student')}
                icon={GraduationCap}
                title={t('Sou estudante')}
                subtitle={t('Procuro quarto para arrendar')}
              />
              <SelectableCard
                selected={accountType === 'landlord'}
                onPress={() => selectAccountType('landlord')}
                icon={Home}
                title={t('Sou senhorio')}
                subtitle={t('Tenho quartos para arrendar')}
              />

              <Button
                onPress={() => setStep(2)}
                disabled={!accountType}
                className="h-14 rounded-2xl"
              >
                <ButtonText>{t('Continuar')}</ButtonText>
              </Button>
            </VStack>
          )}

          {step === 2 && accountType === 'student' && (
            <VStack className="gap-6">
              <VStack className="gap-2">
                <Text size="2xl" bold className="text-typography-900">
                  {t('Tipo de estudante')}
                </Text>
                <Text className="text-typography-500">
                  {t('Vais estudar em Portugal ou vens de outro país?')}
                </Text>
              </VStack>

              <SelectableCard
                selected={studentType === 'national'}
                onPress={() => form.setValue('studentType', 'national')}
                icon={MapPin}
                title={t('Nacional')}
                subtitle={t('Estudo em Portugal')}
              />
              <SelectableCard
                selected={studentType === 'international'}
                onPress={() => form.setValue('studentType', 'international')}
                icon={Globe}
                title={t('Internacional')}
                subtitle={t('Vou estudar vindo de outro país')}
              />

              <Button
                onPress={() => setStep(3)}
                disabled={!studentType}
                className="h-14 rounded-2xl"
              >
                <ButtonText>{t('Continuar')}</ButtonText>
              </Button>
            </VStack>
          )}

          {step === 2 && accountType === 'landlord' && (
            <VStack className="gap-6">
              <VStack className="gap-2">
                <Text size="2xl" bold className="text-typography-900">
                  {t('Tipo de senhorio')}
                </Text>
                <Text className="text-typography-500">
                  {t('Arrendas os teus próprios quartos ou geres imóveis?')}
                </Text>
              </VStack>

              <SelectableCard
                selected={landlordType === 'individual'}
                onPress={() => form.setValue('landlordType', 'individual')}
                icon={User}
                title={t('Em nome individual')}
                subtitle={t('Arrendo quartos a título pessoal')}
              />
              <SelectableCard
                selected={landlordType === 'property_manager'}
                onPress={() => form.setValue('landlordType', 'property_manager')}
                icon={Building2}
                title={t('Gestor de imóveis')}
                subtitle={t('Giro imóveis para terceiros')}
              />

              <Button
                onPress={() => setStep(3)}
                disabled={!landlordType}
                className="h-14 rounded-2xl"
              >
                <ButtonText>{t('Continuar')}</ButtonText>
              </Button>
            </VStack>
          )}

          {step === 3 && (
            <VStack className="gap-6">
              <VStack className="gap-2">
                <Text size="2xl" bold className="text-typography-900">
                  {t('Criar conta')}
                </Text>
                <HStack className="w-full items-center justify-between">
                  <Text className="text-typography-500 text-sm">
                    {accountLabel} · {subtypeLabel}
                  </Text>
                  <Pressable onPress={() => setStep(1)}>
                    <Text className="text-primary-600">{t('Alterar')}</Text>
                  </Pressable>
                </HStack>
              </VStack>

              <VStack className="w-full gap-6">
                <Controller
                  control={control}
                  name="name"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <FormControl isInvalid={!!errors.name}>
                      <FormControlLabel>
                        <FormControlLabelText className="text-typography-400 font-body text-sm">
                          {t('Nome completo')}
                        </FormControlLabelText>
                      </FormControlLabel>
                      <Input
                        size="md"
                        className="border-outline-100 bg-background-0 h-14 rounded-lg"
                      >
                        <InputField
                          value={value}
                          onChangeText={onChange}
                          onBlur={onBlur}
                          placeholder={t('ex: João Silva')}
                          autoCapitalize="words"
                          returnKeyType="next"
                          className="placeholder:text-typography-400"
                        />
                      </Input>
                      <FormControlError>
                        <FormControlErrorText>{errors.name?.message}</FormControlErrorText>
                      </FormControlError>
                    </FormControl>
                  )}
                />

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
                      <Input
                        size="md"
                        className="border-outline-100 bg-background-0 h-14 rounded-lg"
                      >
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
                        isVisible={showConfirm}
                        onToggleVisibility={() => setShowConfirm((v) => !v)}
                        returnKeyType="next"
                      />
                      <FormControlError>
                        <FormControlErrorText>
                          {errors.confirmPassword?.message}
                        </FormControlErrorText>
                      </FormControlError>
                    </FormControl>
                  )}
                />

                {accountType === 'student' && studentType === 'international' && (
                  <Controller
                    control={control}
                    name="country"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <FormControl isInvalid={!!errors.country}>
                        <FormControlLabel>
                          <FormControlLabelText className="text-typography-400 font-body text-sm">
                            {t('País de origem')}
                          </FormControlLabelText>
                        </FormControlLabel>
                        <Input
                          size="md"
                          className="border-outline-100 bg-background-0 h-14 rounded-lg"
                        >
                          <InputField
                            value={value ?? ''}
                            onChangeText={onChange}
                            onBlur={onBlur}
                            placeholder={t('ex: Brasil')}
                            returnKeyType="next"
                            className="placeholder:text-typography-400"
                          />
                        </Input>
                        <FormControlError>
                          <FormControlErrorText>{errors.country?.message}</FormControlErrorText>
                        </FormControlError>
                      </FormControl>
                    )}
                  />
                )}

                {accountType === 'landlord' && landlordType === 'property_manager' && (
                  <>
                    <Controller
                      control={control}
                      name="companyName"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <FormControl isInvalid={!!errors.companyName}>
                          <FormControlLabel>
                            <FormControlLabelText className="text-typography-400 font-body text-sm">
                              {t('Nome da empresa')}
                            </FormControlLabelText>
                          </FormControlLabel>
                          <Input
                            size="md"
                            className="border-outline-100 bg-background-0 h-14 rounded-lg"
                          >
                            <InputField
                              value={value ?? ''}
                              onChangeText={onChange}
                              onBlur={onBlur}
                              placeholder={t('ex: Agyliza Imobiliária, Lda.')}
                              returnKeyType="next"
                              className="placeholder:text-typography-400"
                            />
                          </Input>
                          <FormControlError>
                            <FormControlErrorText>
                              {errors.companyName?.message}
                            </FormControlErrorText>
                          </FormControlError>
                        </FormControl>
                      )}
                    />

                    <Controller
                      control={control}
                      name="nif"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <FormControl isInvalid={!!errors.nif}>
                          <FormControlLabel>
                            <FormControlLabelText className="text-typography-400 font-body text-sm">
                              {t('NIF')}
                            </FormControlLabelText>
                          </FormControlLabel>
                          <Input
                            size="md"
                            className="border-outline-100 bg-background-0 h-14 rounded-lg"
                          >
                            <InputField
                              value={value ?? ''}
                              onChangeText={onChange}
                              onBlur={onBlur}
                              placeholder={t('ex: 123456789')}
                              keyboardType="number-pad"
                              maxLength={9}
                              returnKeyType="done"
                              className="placeholder:text-typography-400"
                            />
                          </Input>
                          <FormControlError>
                            <FormControlErrorText>{errors.nif?.message}</FormControlErrorText>
                          </FormControlError>
                          <CompanyHint
                            nif={value}
                            companyName={companyName}
                            onUseName={(name) =>
                              form.setValue('companyName', name, { shouldValidate: true })
                            }
                          />
                        </FormControl>
                      )}
                    />
                  </>
                )}

                <Controller
                  control={control}
                  name="acceptTerms"
                  render={({ field }) => (
                    <FormControl isInvalid={!!errors.acceptTerms}>
                      <HStack className="items-start gap-3">
                        <Checkbox
                          value="accept-terms"
                          isChecked={field.value === true}
                          onChange={field.onChange}
                          className="mt-0.5"
                        >
                          <CheckboxIndicator>
                            <CheckboxIcon as={Check} />
                          </CheckboxIndicator>
                        </Checkbox>
                        <Text size="sm" className="text-typography-500 flex-1">
                          {t('Li e aceito os')}{' '}
                          <Text
                            size="sm"
                            onPress={() => void openLegal('terms')}
                            className="text-primary-600 font-body-medium"
                          >
                            {t('Termos de Uso')}
                          </Text>{' '}
                          {t('e a')}{' '}
                          <Text
                            size="sm"
                            onPress={() => void openLegal('privacy')}
                            className="text-primary-600 font-body-medium"
                          >
                            {t('Política de Privacidade')}
                          </Text>
                          .
                        </Text>
                      </HStack>
                      <FormControlError>
                        <FormControlErrorText>{errors.acceptTerms?.message}</FormControlErrorText>
                      </FormControlError>
                    </FormControl>
                  )}
                />

                <Button
                  onPress={() => handleSubmit(onSubmit)()}
                  disabled={register.isPending}
                  className="h-14 rounded-2xl"
                >
                  {register.isPending && <ButtonSpinner color="white" />}
                  <ButtonText>{t('Criar conta')}</ButtonText>
                </Button>

                <SocialAuth />

                <HStack className="items-center justify-center">
                  <Text className="text-typography-500">{t('Já tenho conta?')} </Text>
                  <Pressable onPress={() => router.push('/login')}>
                    <Text className="text-primary-600 font-body-bold">{t('Entrar')}</Text>
                  </Pressable>
                </HStack>
              </VStack>
            </VStack>
          )}
        </VStack>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
