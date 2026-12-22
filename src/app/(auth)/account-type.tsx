import { Redirect } from 'expo-router';
import { Building2, Globe, GraduationCap, Home, MapPin, User } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dialog } from '@/components/dialog';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/FadeInView';
import {
  FormControl,
  FormControlError,
  FormControlErrorText,
  FormControlLabel,
  FormControlLabelText,
} from '@/components/ui/form-control';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { SelectableCard } from '@/features/auth/components/selectable-card';
import { useAuthUser, useSignOut } from '@/features/auth/hooks';
import { useSaveProfile } from '@/features/users/hooks';
import type { UserProfileInput } from '@/features/users/schemas';

type AccountType = 'student' | 'landlord';
type StudentType = 'national' | 'international';
type LandlordType = 'individual' | 'property_manager';

export default function AccountTypeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuthUser();
  const saveProfile = useSaveProfile();
  const signOut = useSignOut();

  const [step, setStep] = useState(1);
  const [accountType, setAccountType] = useState<AccountType | null>(null);
  const [studentType, setStudentType] = useState<StudentType | null>(null);
  const [country, setCountry] = useState('');
  const [landlordType, setLandlordType] = useState<LandlordType | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [nif, setNif] = useState('');
  const [nifError, setNifError] = useState<string | null>(null);

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  const name = user.displayName ?? user.email?.split('@')[0] ?? '';

  const validateDetails = (): boolean => {
    if (accountType === 'landlord' && landlordType === 'property_manager') {
      if (!companyName.trim()) return false;
      if (!/^\d{9}$/.test(nif)) {
        setNifError('O NIF deve ter 9 dígitos');
        return false;
      }
    }
    setNifError(null);
    return true;
  };

  const handleSubmit = () => {
    if (!accountType) return;
    if (!validateDetails()) return;

    let profile: UserProfileInput;
    if (accountType === 'student') {
      profile = {
        name,
        email: user.email ?? '',
        photoURL: user.photoURL ?? undefined,
        onboardingCompleted: true,
        accountType: 'student',
        studentType: studentType ?? 'national',
        ...(studentType === 'international' ? { country: country.trim() || undefined } : {}),
      };
    } else {
      profile = {
        name,
        email: user.email ?? '',
        photoURL: user.photoURL ?? undefined,
        onboardingCompleted: true,
        accountType: 'landlord',
        landlordType: landlordType ?? 'individual',
        ...(landlordType === 'property_manager'
          ? { companyName: companyName.trim(), nif: nif.trim() }
          : {}),
      };
    }

    const save = () =>
      saveProfile.mutate(profile, {
        onError: (error) =>
          void dialog.fromError(error, { title: 'Não foi possível criar o perfil', onRetry: save }),
      });
    save();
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
        <VStack className="gap-6 px-8 pt-8 pb-8">
          {step === 1 && (
            <FadeInView>
              <VStack className="gap-6">
                <VStack className="gap-2">
                  <Text size="2xl" bold className="text-typography-900">
                    Quem és?
                  </Text>
                  <Text className="text-typography-500">
                    Escolhe o teu perfil para personalizarmos a tua conta.
                  </Text>
                </VStack>

                <SelectableCard
                  selected={accountType === 'student'}
                  onPress={() => setAccountType('student')}
                  icon={GraduationCap}
                  title="Sou estudante"
                  subtitle="Procuro quarto para arrendar"
                />
                <SelectableCard
                  selected={accountType === 'landlord'}
                  onPress={() => setAccountType('landlord')}
                  icon={Home}
                  title="Sou senhorio"
                  subtitle="Tenho quartos para arrendar"
                />

                <Button
                  onPress={() => setStep(2)}
                  disabled={!accountType}
                  className="h-14 rounded-2xl"
                >
                  <ButtonText>Continuar</ButtonText>
                </Button>
              </VStack>
            </FadeInView>
          )}

          {step === 2 && accountType === 'student' && (
            <FadeInView>
              <VStack className="gap-6">
                <VStack className="gap-2">
                  <Text size="2xl" bold className="text-typography-900">
                    Tipo de estudante
                  </Text>
                  <Text className="text-typography-500">
                    Vais estudar em Portugal ou vens de outro país?
                  </Text>
                </VStack>

                <SelectableCard
                  selected={studentType === 'national'}
                  onPress={() => setStudentType('national')}
                  icon={MapPin}
                  title="Nacional"
                  subtitle="Estudo em Portugal"
                />
                <SelectableCard
                  selected={studentType === 'international'}
                  onPress={() => setStudentType('international')}
                  icon={Globe}
                  title="Internacional"
                  subtitle="Vou estudar vindo de outro país"
                />

                {studentType === 'international' && (
                  <FormControl>
                    <FormControlLabel>
                      <FormControlLabelText className="text-typography-400 font-body text-sm">
                        País de origem
                      </FormControlLabelText>
                    </FormControlLabel>
                    <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
                      <InputField
                        value={country}
                        onChangeText={setCountry}
                        placeholder="ex: Brasil"
                        className="placeholder:text-typography-400"
                      />
                    </Input>
                  </FormControl>
                )}

                <Button
                  onPress={handleSubmit}
                  disabled={!studentType || saveProfile.isPending}
                  className="h-14 rounded-2xl"
                >
                  {saveProfile.isPending && <ButtonSpinner color="white" />}
                  <ButtonText>Concluir</ButtonText>
                </Button>
              </VStack>
            </FadeInView>
          )}

          {step === 2 && accountType === 'landlord' && (
            <FadeInView>
              <VStack className="gap-6">
                <VStack className="gap-2">
                  <Text size="2xl" bold className="text-typography-900">
                    Tipo de senhorio
                  </Text>
                  <Text className="text-typography-500">
                    Arrendas os teus próprios quartos ou geres imóveis?
                  </Text>
                </VStack>

                <SelectableCard
                  selected={landlordType === 'individual'}
                  onPress={() => setLandlordType('individual')}
                  icon={User}
                  title="Em nome individual"
                  subtitle="Arrendo quartos a título pessoal"
                />
                <SelectableCard
                  selected={landlordType === 'property_manager'}
                  onPress={() => setLandlordType('property_manager')}
                  icon={Building2}
                  title="Gestor de imóveis"
                  subtitle="Giro imóveis para terceiros"
                />

                {landlordType === 'property_manager' && (
                  <>
                    <FormControl>
                      <FormControlLabel>
                        <FormControlLabelText className="text-typography-400 font-body text-sm">
                          Nome da empresa
                        </FormControlLabelText>
                      </FormControlLabel>
                      <Input
                        size="md"
                        className="border-outline-100 bg-background-0 h-14 rounded-lg"
                      >
                        <InputField
                          value={companyName}
                          onChangeText={setCompanyName}
                          placeholder="ex: Agyliza Imobiliária, Lda."
                          className="placeholder:text-typography-400"
                        />
                      </Input>
                    </FormControl>

                    <FormControl isInvalid={!!nifError}>
                      <FormControlLabel>
                        <FormControlLabelText className="text-typography-400 font-body text-sm">
                          NIF
                        </FormControlLabelText>
                      </FormControlLabel>
                      <Input
                        size="md"
                        className="border-outline-100 bg-background-0 h-14 rounded-lg"
                      >
                        <InputField
                          value={nif}
                          onChangeText={(v) => {
                            setNif(v);
                            if (nifError) setNifError(null);
                          }}
                          placeholder="ex: 123456789"
                          keyboardType="number-pad"
                          maxLength={9}
                          className="placeholder:text-typography-400"
                        />
                      </Input>
                      <FormControlError>
                        <FormControlErrorText>{nifError}</FormControlErrorText>
                      </FormControlError>
                    </FormControl>
                  </>
                )}

                <Button
                  onPress={handleSubmit}
                  disabled={!landlordType || saveProfile.isPending}
                  className="h-14 rounded-2xl"
                >
                  {saveProfile.isPending && <ButtonSpinner color="white" />}
                  <ButtonText>Concluir</ButtonText>
                </Button>
              </VStack>
            </FadeInView>
          )}

          <Pressable onPress={() => signOut.mutate()} className="items-center py-2">
            <Text className="text-typography-500">Terminar sessão</Text>
          </Pressable>
        </VStack>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
