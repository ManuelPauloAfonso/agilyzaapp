import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import { usePreventRemove, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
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
import { DetailLoading } from '@/components/feedback/LoadFailedNotice';
import { ProfileSkeleton } from '@/components/feedback/skeletons';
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
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { HobbiesField } from '@/features/hobbies/components/HobbiesField';
import { addHobby } from '@/features/hobbies/hobbies';
import { CurrentLocationFields } from '@/features/location/CurrentLocationFields';
import { PhotoSourceSheet } from '@/features/media/PhotoSourceSheet';
import { type PhotoSource, pickImages } from '@/features/media/pick-images';
import { PhoneField } from '@/features/phone/PhoneField';
import { compressAvatar, initialsOf } from '@/features/users/avatar';
import { avatarUrl } from '@/features/users/avatar-url';
import { CompanyHint } from '@/features/users/components/CompanyHint';
import { useMyProfile, useUpdateProfile } from '@/features/users/hooks';
import {
  makeProfileEditSchema,
  type ProfileEditValues,
  type UserPhoto,
  type UserProfile,
  type UserProfileInput,
} from '@/features/users/schemas';
import { t } from '@/i18n';
import { auth } from '@/lib/firebase';
import { newFileId, storagePaths, uploadFile } from '@/lib/storage';

function toDefaultValues(profile: UserProfile): ProfileEditValues {
  const isStudent = profile.accountType === 'student';
  return {
    accountType: profile.accountType,
    name: profile.name,
    phone: profile.phone ?? '',
    city: profile.city ?? '',
    // Contas antigas: os "nacionais" não tinham país.
    country: isStudent
      ? (profile.country ?? (profile.studentType === 'national' ? 'Portugal' : ''))
      : undefined,
    university: isStudent ? (profile.university ?? '') : undefined,
    course: isStudent ? (profile.course ?? '') : undefined,
    nationality: isStudent ? (profile.nationality ?? '') : undefined,
    aboutMe: profile.aboutMe ?? '',
    hobbies: isStudent ? (profile.hobbies ?? []) : undefined,
    hobbyDraft: isStudent ? '' : undefined,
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

export default function EditProfileScreen() {
  const profileQuery = useMyProfile();
  const { data: profile } = profileQuery;
  const insets = useSafeAreaInsets();

  if (profile === undefined) {
    return (
      <DetailLoading queries={[profileQuery]}>
        <Box className="px-6" style={{ paddingTop: insets.top + 80 }}>
          <ProfileSkeleton />
        </Box>
      </DetailLoading>
    );
  }

  if (!profile) {
    return (
      <Box className="bg-background-0 flex-1">
        <HStack className="items-center gap-2 px-4 py-3" style={{ paddingTop: insets.top + 8 }}>
          <EditBackButton />
          <Text className="text-typography-600 font-body-medium">{t('Editar perfil')}</Text>
        </HStack>
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Text bold size="lg" className="text-typography-900 text-center">
            {t('Perfil não encontrado')}
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            {t('Complete o seu registo antes de editar o perfil.')}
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
      <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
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
    setValue,
    formState: { errors },
  } = form;

  const countryValue = useWatch({ control, name: 'country' }) ?? '';
  const cityValue = useWatch({ control, name: 'city' }) ?? '';

  const nameValue = useWatch({ control, name: 'name' }) ?? '';
  const nifValue = useWatch({ control, name: 'nif' });
  const companyValue = useWatch({ control, name: 'companyName' });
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
        title: t('Descartar alterações?'),
        message: t('As alterações que não guardou serão perdidas.'),
        confirmLabel: t('Descartar'),
        destructive: true,
      })
      .then((r) => {
        if (!r.ok) return;
        setForceLeave(true);
        repeat();
      });
  });

  const saving = progress !== null || updateProfile.isPending;

  const [sourceOpen, setSourceOpen] = useState(false);

  // Câmara ou galeria, com corte quadrado (o avatar é redondo).
  const pickPhoto = async (source: PhotoSource) => {
    const uris = await pickImages(source, { square: true });
    const uri = uris?.[0];
    if (!uri) return;
    setNewPhotoUri(uri);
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
        if (!uid) throw new Error(t('Sessão terminada. Entre de novo para mudar a foto.'));
        const compressed = await compressAvatar(newPhotoUri);
        const url = await uploadFile(compressed, storagePaths.avatar(uid, newFileId()), {
          onProgress: setProgress,
        });
        photo = { publicId: null, url };
        photoURL = url;
      } catch (error) {
        setProgress(null);
        void dialog.fromError(error, {
          title: t('Não foi possível enviar a foto'),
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
            country: values.country,
            university: values.university?.trim(),
            course: values.course?.trim(),
            nationality: values.nationality?.trim() || undefined,
            aboutMe: values.aboutMe?.trim() || undefined,
            hobbies: addHobby(values.hobbies ?? [], values.hobbyDraft ?? ''),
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
      toast.success(t('Perfil atualizado'));
      router.back();
    } catch (error) {
      setProgress(null);
      void dialog.fromError(error, {
        title: t('Não foi possível guardar o perfil'),
        onRetry: () => void onSubmit(values),
      });
    }
  };

  const progressPercent = Math.round((progress ?? 0) * 100);
  const isStudent = profile.accountType === 'student';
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
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium">{t('Editar perfil')}</Text>
      </HStack>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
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
                  onPress={() => setSourceOpen(true)}
                  action="secondary"
                  variant="outline"
                  disabled={saving}
                  className="h-11 rounded-2xl px-4"
                >
                  <ButtonText>{hasPhoto ? t('Alterar foto') : t('Adicionar foto')}</ButtonText>
                </Button>
                {hasPhoto ? (
                  <Button
                    onPress={removePhoto}
                    action="negative"
                    variant="outline"
                    disabled={saving}
                    className="h-11 rounded-2xl px-4"
                  >
                    <ButtonText>{t('Remover foto')}</ButtonText>
                  </Button>
                ) : null}
              </HStack>
            </VStack>

            <TextField
              control={control}
              name="name"
              label={t('Nome')}
              error={errors.name?.message}
              placeholder={t('ex: João Silva')}
              autoCapitalize="words"
              returnKeyType="next"
            />

            <Controller
              control={control}
              name="phone"
              render={({ field: { onChange, onBlur, value } }) => (
                <PhoneField
                  label={t('Telemóvel')}
                  value={value}
                  onChange={onChange}
                  onBlur={onBlur}
                  error={errors.phone?.message}
                />
              )}
            />

            {isStudent ? (
              <CurrentLocationFields
                value={{ country: countryValue, city: cityValue }}
                onChange={(next) => {
                  const options = { shouldDirty: true, shouldValidate: true };
                  if (next.country !== countryValue) setValue('country', next.country, options);
                  if (next.city !== cityValue) setValue('city', next.city, options);
                }}
                errors={{ country: errors.country?.message, city: errors.city?.message }}
              />
            ) : (
              <TextField
                control={control}
                name="city"
                label={t('Cidade')}
                error={errors.city?.message}
                placeholder={t('ex: Lisboa')}
                autoCapitalize="words"
                returnKeyType="next"
              />
            )}

            {isStudent ? (
              <>
                <TextField
                  control={control}
                  name="university"
                  label={t('Universidade')}
                  error={errors.university?.message}
                  placeholder={t('ex: Universidade de Lisboa')}
                  autoCapitalize="words"
                  returnKeyType="next"
                />
                <TextField
                  control={control}
                  name="course"
                  label={t('Curso')}
                  error={errors.course?.message}
                  placeholder={t('ex: Engenharia Informática')}
                  autoCapitalize="sentences"
                  returnKeyType="next"
                />
                <TextField
                  control={control}
                  name="nationality"
                  label={t('Nacionalidade (opcional)')}
                  error={errors.nationality?.message}
                  placeholder={t('ex: Brasileira')}
                  autoCapitalize="words"
                  returnKeyType="next"
                />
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
                        {t('Sobre mim')}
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
                        placeholder={t('Conte um pouco sobre si…')}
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

            {isStudent ? (
              <Controller
                control={control}
                name="hobbies"
                render={({ field: hobbies }) => (
                  <Controller
                    control={control}
                    name="hobbyDraft"
                    render={({ field: draft }) => (
                      <FormControl isInvalid={!!errors.hobbyDraft}>
                        <HobbiesField
                          values={hobbies.value ?? []}
                          onChange={hobbies.onChange}
                          text={draft.value ?? ''}
                          onChangeText={draft.onChange}
                          hint={t('Servem para ver o que tem em comum com quem vive nas casas.')}
                        />
                        <FormControlError>
                          <FormControlErrorText>{errors.hobbyDraft?.message}</FormControlErrorText>
                        </FormControlError>
                      </FormControl>
                    )}
                  />
                )}
              />
            ) : null}

            {isManager ? (
              <>
                <TextField
                  control={control}
                  name="companyName"
                  label={t('Nome da empresa')}
                  error={errors.companyName?.message}
                  placeholder={t('ex: Agyliza Imobiliária, Lda.')}
                  autoCapitalize="words"
                  returnKeyType="next"
                />
                <TextField
                  control={control}
                  name="nif"
                  label={t('NIF')}
                  error={errors.nif?.message}
                  placeholder={t('ex: 123456789')}
                  keyboardType="number-pad"
                  maxLength={9}
                  returnKeyType="done"
                />
                <CompanyHint
                  nif={nifValue}
                  companyName={companyValue}
                  onUseName={(name) =>
                    form.setValue('companyName', name, { shouldDirty: true, shouldValidate: true })
                  }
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
                  {t('A enviar foto…')}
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
            <ButtonText>{t('Guardar')}</ButtonText>
          </Button>
        </Box>
      </KeyboardAvoidingView>

      <PhotoSourceSheet
        isOpen={sourceOpen}
        onClose={() => setSourceOpen(false)}
        onPick={(source) => void pickPhoto(source)}
        title={t('Foto de perfil')}
      />
    </Box>
  );
}
