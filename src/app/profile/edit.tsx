import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { usePreventRemove, useRouter } from 'expo-router';
import { ArrowLeft, ImageOff } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import {
  type Control,
  Controller,
  type FieldPath,
  type Resolver,
  useForm,
  useWatch,
} from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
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
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { PhoneField } from '@/features/phone/PhoneField';
import { compressAvatar, initialsOf } from '@/features/users/avatar';
import { avatarUrl } from '@/features/users/avatar-url';
import { useMyProfile, useUpdateProfile } from '@/features/users/hooks';
import {
  makeProfileEditSchema,
  type ProfileEditValues,
  type UserPhoto,
  type UserProfile,
  type UserProfileInput,
} from '@/features/users/schemas';
import { auth } from '@/lib/firebase';
import { newFileId, storagePaths, uploadFile } from '@/lib/storage';

function toDefaultValues(profile: UserProfile): ProfileEditValues {
  const isStudent = profile.accountType === 'student';
  return {
    accountType: profile.accountType,
    name: profile.name,
    phone: profile.phone ?? '',
    city: profile.city ?? '',
    university: isStudent ? (profile.university ?? '') : undefined,
    course: isStudent ? (profile.course ?? '') : undefined,
    nationality: isStudent ? (profile.nationality ?? '') : undefined,
    aboutMe: profile.aboutMe ?? '',
    companyName: !isStudent ? (profile.companyName ?? '') : undefined,
    nif: !isStudent ? (profile.nif ?? '') : undefined,
  };
}

function normalizePhone(value: string): string | undefined {
  const v = value.trim();
  if (v === '' || v === '+') return undefined;
  return v;
}

type TextFieldProps = {
  control: Control<ProfileEditValues>;
  name: FieldPath<ProfileEditValues>;
  label: string;
  error?: string;
  placeholder?: string;
  keyboardType?: 'default' | 'number-pad' | 'phone-pad' | 'email-address';
  maxLength?: number;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  returnKeyType?: 'done' | 'next';
};

function TextField({
  control,
  name,
  label,
  error,
  placeholder,
  keyboardType,
  maxLength,
  autoCapitalize,
  returnKeyType,
}: TextFieldProps) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value } }) => (
        <FormControl isInvalid={!!error}>
          <FormControlLabel>
            <FormControlLabelText className="text-typography-400 font-body text-sm">
              {label}
            </FormControlLabelText>
          </FormControlLabel>
          <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
            <InputField
              value={(value as string | undefined) ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder={placeholder}
              keyboardType={keyboardType}
              maxLength={maxLength}
              autoCapitalize={autoCapitalize}
              returnKeyType={returnKeyType}
              className="placeholder:text-typography-400"
            />
          </Input>
          <FormControlError>
            <FormControlErrorText>{error}</FormControlErrorText>
          </FormControlError>
        </FormControl>
      )}
    />
  );
}

function LoadingState() {
  return (
    <Box className="bg-background-0 flex-1 items-center justify-center">
      <Spinner color="#E30A14" size="large" />
    </Box>
  );
}

export default function EditProfileScreen() {
  const { data: profile, isPending } = useMyProfile();
  const insets = useSafeAreaInsets();

  if (isPending) return <LoadingState />;

  if (!profile) {
    return (
      <Box className="bg-background-0 flex-1">
        <HStack className="items-center gap-2 px-4 py-3" style={{ paddingTop: insets.top + 8 }}>
          <EditBackButton />
          <Text className="text-typography-600 font-body-medium">Editar perfil</Text>
        </HStack>
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Text bold size="lg" className="text-typography-900 text-center">
            Perfil não encontrado
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            Complete o seu registo antes de editar o perfil.
          </Text>
        </VStack>
      </Box>
    );
  }

  return <EditProfileForm profile={profile} />;
}

function EditBackButton() {
  const router = useRouter();
  return (
    <Pressable onPress={() => router.back()} className="-ml-2 p-2">
      <Icon as={ArrowLeft} size="md" className="text-typography-700" />
    </Pressable>
  );
}

function EditProfileForm({ profile }: { profile: UserProfile }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useFeedbackToast();
  const updateProfile = useUpdateProfile();

  const [newPhotoUri, setNewPhotoUri] = useState<string | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [forceLeave, setForceLeave] = useState(false);
  const submittedRef = useRef(false);

  const schema = useMemo(
    () =>
      makeProfileEditSchema({
        accountType: profile.accountType,
        studentType: profile.accountType === 'student' ? profile.studentType : undefined,
        landlordType: profile.accountType === 'landlord' ? profile.landlordType : undefined,
      }),
    [profile],
  );

  const form = useForm<ProfileEditValues>({
    resolver: zodResolver(schema) as unknown as Resolver<ProfileEditValues>,
    defaultValues: toDefaultValues(profile),
    mode: 'onTouched',
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = form;

  const nameValue = useWatch({ control, name: 'name' }) ?? '';
  const initials = initialsOf(nameValue);

  const existingPhoto = profile.photo;
  const existingPhotoURL = profile.photoURL;
  const previewUri = photoRemoved
    ? null
    : (newPhotoUri ?? avatarUrl(existingPhoto, existingPhotoURL));
  const hasPhoto = !!previewUri;

  const photoDirty = newPhotoUri !== null || photoRemoved;
  const dirty = form.formState.isDirty || photoDirty;
  const preventRemove = dirty && !forceLeave && !submittedRef.current;

  const disablePrevention = usePreventRemove(preventRemove, ({ repeat }) => {
    dialog
      .confirm({
        title: 'Descartar alterações?',
        message: 'As alterações que não guardou serão perdidas.',
        confirmLabel: 'Descartar',
        destructive: true,
      })
      .then((r) => {
        if (!r.ok) return;
        setForceLeave(true);
        repeat();
      });
  });

  const saving = progress !== null || updateProfile.isPending;

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      void dialog.permission({
        icon: ImageOff,
        title: 'Sem acesso às fotos',
        message: 'Ative o acesso às fotos para a Agyliza nas Definições e tente de novo.',
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset) return;

    setNewPhotoUri(asset.uri);
    setPhotoRemoved(false);
  };

  const removePhoto = () => {
    setNewPhotoUri(null);
    setPhotoRemoved(true);
  };

  const onSubmit = async (values: ProfileEditValues) => {
    if (saving) return;

    // 1) Foto nova → comprime e envia; removida → sem foto; senão mantém.
    let photo: UserPhoto | null | undefined;
    let photoURL: string | null | undefined;
    if (newPhotoUri) {
      setProgress(0);
      try {
        const uid = auth.currentUser?.uid;
        if (!uid) throw new Error('Sessão terminada. Entre de novo para mudar a foto.');
        const compressed = await compressAvatar(newPhotoUri);
        const url = await uploadFile(compressed, storagePaths.avatar(uid, newFileId()), {
          onProgress: setProgress,
        });
        photo = { publicId: null, url };
        photoURL = url;
      } catch (error) {
        setProgress(null);
        void dialog.fromError(error, {
          title: 'Não foi possível enviar a foto',
          onRetry: () => void onSubmit(values),
        });
        return;
      }
    } else if (photoRemoved) {
      photo = null;
      photoURL = null;
    } else {
      photo = existingPhoto;
      photoURL = existingPhotoURL;
    }

    const input: UserProfileInput =
      profile.accountType === 'student'
        ? {
            name: values.name.trim(),
            email: profile.email,
            phone: normalizePhone(values.phone),
            city: values.city.trim(),
            photo,
            photoURL,
            onboardingCompleted: true,
            accountType: 'student',
            studentType: profile.studentType,
            country: profile.country,
            university: values.university?.trim(),
            course: values.course?.trim(),
            nationality:
              profile.studentType === 'international'
                ? values.nationality?.trim() || undefined
                : undefined,
            aboutMe: values.aboutMe?.trim() || undefined,
          }
        : {
            name: values.name.trim(),
            email: profile.email,
            phone: normalizePhone(values.phone),
            city: values.city.trim(),
            photo,
            photoURL,
            onboardingCompleted: true,
            accountType: 'landlord',
            landlordType: profile.landlordType,
            aboutMe:
              profile.landlordType === 'individual'
                ? values.aboutMe?.trim() || undefined
                : undefined,
            companyName:
              profile.landlordType === 'property_manager' ? values.companyName?.trim() : undefined,
            nif: profile.landlordType === 'property_manager' ? values.nif?.trim() : undefined,
          };

    try {
      await updateProfile.mutateAsync(input);
      submittedRef.current = true;
      setForceLeave(true);
      disablePrevention();
      toast.success('Perfil atualizado');
      router.back();
    } catch (error) {
      setProgress(null);
      void dialog.fromError(error, {
        title: 'Não foi possível guardar o perfil',
        onRetry: () => void onSubmit(values),
      });
    }
  };

  const progressPercent = Math.round((progress ?? 0) * 100);
  const isStudent = profile.accountType === 'student';
  const isInternational = isStudent && profile.studentType === 'international';
  const isIndividual = profile.accountType === 'landlord' && profile.landlordType === 'individual';
  const isManager =
    profile.accountType === 'landlord' && profile.landlordType === 'property_manager';
  const showAboutMe = isStudent || isIndividual;

  return (
    <Box className="bg-background-0 flex-1">
      <HStack
        className="border-outline-100 items-center gap-2 border-b px-4 py-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable onPress={() => router.back()} className="-ml-2 p-2">
          <Icon as={ArrowLeft} size="md" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium">Editar perfil</Text>
      </HStack>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
          pointerEvents={saving ? 'none' : 'auto'}
        >
          <VStack className="gap-6 px-6 pt-6">
            {/* Foto */}
            <VStack className="items-center gap-3">
              {previewUri ? (
                <Image
                  source={{ uri: previewUri }}
                  className="bg-primary-100 h-24 w-24 rounded-full"
                  contentFit="cover"
                  transition={150}
                />
              ) : (
                <Box className="bg-primary-100 h-24 w-24 items-center justify-center rounded-full">
                  <Text bold size="2xl" className="text-primary-600">
                    {initials}
                  </Text>
                </Box>
              )}
              <HStack className="gap-3">
                <Button
                  onPress={pickPhoto}
                  action="secondary"
                  variant="outline"
                  disabled={saving}
                  className="h-11 rounded-2xl px-4"
                >
                  <ButtonText>{hasPhoto ? 'Alterar foto' : 'Adicionar foto'}</ButtonText>
                </Button>
                {hasPhoto ? (
                  <Button
                    onPress={removePhoto}
                    action="negative"
                    variant="outline"
                    disabled={saving}
                    className="h-11 rounded-2xl px-4"
                  >
                    <ButtonText>Remover foto</ButtonText>
                  </Button>
                ) : null}
              </HStack>
            </VStack>

            <TextField
              control={control}
              name="name"
              label="Nome"
              error={errors.name?.message}
              placeholder="ex: João Silva"
              autoCapitalize="words"
              returnKeyType="next"
            />

            <Controller
              control={control}
              name="phone"
              render={({ field: { onChange, onBlur, value } }) => (
                <PhoneField
                  label="Telemóvel"
                  value={value}
                  onChange={onChange}
                  onBlur={onBlur}
                  error={errors.phone?.message}
                />
              )}
            />

            <TextField
              control={control}
              name="city"
              label="Cidade"
              error={errors.city?.message}
              placeholder="ex: Lisboa"
              autoCapitalize="words"
              returnKeyType="next"
            />

            {isStudent ? (
              <>
                <TextField
                  control={control}
                  name="university"
                  label="Universidade"
                  error={errors.university?.message}
                  placeholder="ex: Universidade de Lisboa"
                  autoCapitalize="words"
                  returnKeyType="next"
                />
                <TextField
                  control={control}
                  name="course"
                  label="Curso"
                  error={errors.course?.message}
                  placeholder="ex: Engenharia Informática"
                  autoCapitalize="sentences"
                  returnKeyType="next"
                />
                {isInternational ? (
                  <TextField
                    control={control}
                    name="nationality"
                    label="Nacionalidade"
                    error={errors.nationality?.message}
                    placeholder="ex: Brasileira"
                    autoCapitalize="words"
                    returnKeyType="next"
                  />
                ) : null}
              </>
            ) : null}

            {showAboutMe ? (
              <Controller
                control={control}
                name="aboutMe"
                render={({ field: { onChange, onBlur, value } }) => (
                  <FormControl isInvalid={!!errors.aboutMe}>
                    <FormControlLabel>
                      <FormControlLabelText className="text-typography-400 font-body text-sm">
                        Sobre mim
                      </FormControlLabelText>
                    </FormControlLabel>
                    <Input
                      size="md"
                      className="border-outline-100 bg-background-0 h-28 items-start rounded-lg py-3"
                    >
                      <InputField
                        value={value ?? ''}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        placeholder="Conte um pouco sobre si…"
                        multiline
                        textAlignVertical="top"
                        maxLength={300}
                        className="placeholder:text-typography-400"
                      />
                    </Input>
                    <HStack className="mt-1 justify-between">
                      <FormControlError className="flex-1">
                        <FormControlErrorText>{errors.aboutMe?.message}</FormControlErrorText>
                      </FormControlError>
                      <Text size="xs" className="text-typography-400">
                        {(value ?? '').length}/300
                      </Text>
                    </HStack>
                  </FormControl>
                )}
              />
            ) : null}

            {isManager ? (
              <>
                <TextField
                  control={control}
                  name="companyName"
                  label="Nome da empresa"
                  error={errors.companyName?.message}
                  placeholder="ex: Agyliza Imobiliária, Lda."
                  autoCapitalize="words"
                  returnKeyType="next"
                />
                <TextField
                  control={control}
                  name="nif"
                  label="NIF"
                  error={errors.nif?.message}
                  placeholder="ex: 123456789"
                  keyboardType="number-pad"
                  maxLength={9}
                  returnKeyType="done"
                />
              </>
            ) : null}
          </VStack>
        </ScrollView>

        <Box
          className="border-outline-100 border-t px-6 pt-4"
          style={{ paddingBottom: insets.bottom + 16 }}
        >
          {progress !== null ? (
            <VStack className="mb-3 gap-2">
              <HStack className="items-center justify-between">
                <Text size="sm" className="text-typography-500">
                  A enviar foto…
                </Text>
                <Text size="sm" className="text-typography-700 font-body-medium">
                  {progressPercent}%
                </Text>
              </HStack>
              <Box className="bg-background-100 h-2 overflow-hidden rounded-full">
                <Box
                  className="bg-primary-500 h-full rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </Box>
            </VStack>
          ) : null}

          <Button
            onPress={() => handleSubmit(onSubmit)()}
            disabled={saving}
            className="h-14 rounded-2xl"
          >
            {saving && <ButtonSpinner color="white" />}
            <ButtonText>Guardar</ButtonText>
          </Button>
        </Box>
      </KeyboardAvoidingView>
    </Box>
  );
}
