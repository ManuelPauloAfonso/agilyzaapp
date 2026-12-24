import { zodResolver } from '@hookform/resolvers/zod';
import { onlineManager } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, FilePen, House, MapPinOff, ShieldAlert, Users } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { type Resolver, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { DetailLoading } from '@/components/feedback/LoadFailedNotice';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { Box } from '@/components/ui/box';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser } from '@/features/auth/hooks';
import { usePublishRoom, useRoom } from '@/features/rooms/hooks';
import { isCityCenter } from '@/features/rooms/publish/cities';
import { DetailsStep } from '@/features/rooms/publish/components/DetailsStep';
import { InfoStep } from '@/features/rooms/publish/components/InfoStep';
import { LocationStep } from '@/features/rooms/publish/components/LocationStep';
import { PhotosStep } from '@/features/rooms/publish/components/PhotosStep';
import { ReviewStep } from '@/features/rooms/publish/components/ReviewStep';
import { getRoomLocation } from '@/features/rooms/publish/device-location';
import { emptyPublishValues, roomToPublishValues } from '@/features/rooms/publish/form';
import {
  fromDraftValues,
  type PublishFormValues,
  publishFormSchema,
  toDraftValues,
} from '@/features/rooms/publish/schemas';
import { usePublishDraftStore } from '@/features/rooms/publish/store';
import { uploadRoomPhotos } from '@/features/rooms/publish/upload';
import { addCustomRule } from '@/features/rooms/rules';
import { useMyProfile } from '@/features/users/hooks';
import { t } from '@/i18n';
import { isCancelledError, isFinalError } from '@/lib/errors';

const TOTAL_STEPS = 5;

const STEP_FIELDS: Record<number, (keyof PublishFormValues)[]> = {
  1: ['photos'],
  2: ['title', 'roomType', 'pricePerMonth', 'billsIncluded', 'availableFrom'],
  3: ['city', 'area', 'approxLocation'],
  4: ['furnished', 'privateBathroom', 'floor', 'description', 'rules', 'residents'],
};

export default function PublishScreen() {
  const { roomId } = useLocalSearchParams<{ roomId?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useFeedbackToast();
  const { user } = useAuthUser();
  const { data: profile, isPending: profileLoading } = useMyProfile();
  const roomQuery = useRoom(roomId);
  const publish = usePublishRoom();

  const room = roomQuery.data;
  // Uma falha de rede não é "não encontrado": continua a carregar.
  const roomLoading = !!roomId && !room && !isFinalError(roomQuery.error);
  const notOwner = !!room && !!user && room.ownerId !== user.uid;

  const draftKey = roomId ?? 'new';
  const hydrated = usePublishDraftStore((state) => state.hydrated);
  const drafts = usePublishDraftStore((state) => state.drafts);
  const saveDraft = usePublishDraftStore((state) => state.saveDraft);
  const clearDraft = usePublishDraftStore((state) => state.clearDraft);

  const [step, setStep] = useState(1);
  const [ready, setReady] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [locating, setLocating] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const initialized = useRef(false);
  const published = useRef(false);
  const suppressSave = useRef(false);
  const initialValues = useRef<PublishFormValues | null>(null);
  const stepRef = useRef(step);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const form = useForm<PublishFormValues>({
    resolver: zodResolver(publishFormSchema) as unknown as Resolver<PublishFormValues>,
    defaultValues: emptyPublishValues(),
    mode: 'onTouched',
  });

  // A localização veio do GPS (e não do centro da cidade)? Vem do próprio
  // valor, para continuar certo ao editar um quarto ou retomar um rascunho.
  const approxLocation = form.watch('approxLocation');
  const gpsSet = !!approxLocation && !isCityCenter(approxLocation);

  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  // Só contas de senhorio podem publicar.
  useEffect(() => {
    if (profileLoading || !profile) return;
    if (profile.accountType !== 'landlord') setAccessDenied(true);
  }, [profile, profileLoading]);

  useEffect(() => {
    if (!accessDenied) return;
    void dialog
      .error({
        icon: ShieldAlert,
        title: t('Só contas de senhorio podem publicar quartos'),
        message: t(
          'A sua conta não é de senhorio. Se quiser publicar um quarto, crie uma conta de senhorio.',
        ),
        primaryLabel: t('Voltar'),
      })
      .then(() => router.back());
  }, [accessDenied, router]);

  // Preenche o formulário uma única vez: quarto em edição > rascunho > vazio.
  useEffect(() => {
    if (initialized.current || !hydrated || profileLoading) return;
    if (roomId && roomLoading) return;

    initialized.current = true;

    if (roomId) {
      if (room && (!user || room.ownerId === user.uid)) {
        const roomValues = roomToPublishValues(room);
        initialValues.current = roomValues;

        // Retoma alterações por guardar; caso contrário, usa os dados do anúncio.
        const draft = drafts[roomId];
        if (draft && user && draft.ownerId === user.uid) {
          form.reset(fromDraftValues(draft.values));
          setStep(Math.min(Math.max(draft.step, 1), TOTAL_STEPS));
        } else {
          form.reset(roomValues);
        }
      }
      setReady(true);
      return;
    }

    // O "Descartar rascunho" repõe sempre um formulário novo, não o rascunho.
    const empty = emptyPublishValues();
    initialValues.current = empty;

    const draft = drafts.new;
    if (draft && user && draft.ownerId === user.uid) {
      form.reset(fromDraftValues(draft.values));
      setStep(Math.min(Math.max(draft.step, 1), TOTAL_STEPS));
    } else {
      form.reset(empty);
    }
    setReady(true);
  }, [hydrated, profileLoading, roomId, roomLoading, room, user, drafts, form]);

  // Guarda o rascunho local à medida que o formulário muda.
  useEffect(() => {
    if (!ready || !user || profile?.accountType !== 'landlord') return;
    const subscription = form.watch(() => {
      if (published.current || suppressSave.current) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        if (published.current || suppressSave.current) return;
        saveDraft({
          key: draftKey,
          ownerId: user.uid,
          step: stepRef.current,
          values: toDraftValues(form.getValues()),
          savedAt: Date.now(),
        });
      }, 500);
    });
    return () => {
      subscription.unsubscribe();
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [ready, user, profile, form, draftKey, saveDraft]);

  // Guarda também o passo atual, para retomar no mesmo sítio.
  useEffect(() => {
    if (!ready || !user || profile?.accountType !== 'landlord') return;
    if (published.current || suppressSave.current) return;
    saveDraft({
      key: draftKey,
      ownerId: user.uid,
      step,
      values: toDraftValues(form.getValues()),
      savedAt: Date.now(),
    });
  }, [step, ready, user, draftKey, saveDraft, form, profile?.accountType]);

  const goBack = () => {
    if (step > 1) {
      setStep((current) => current - 1);
      return;
    }
    router.back();
  };

  const goNext = async () => {
    const fields = STEP_FIELDS[step];
    // Regra escrita mas sem carregar em "+": junta-a para não se perder.
    if (step === 4) {
      if (form.getValues('residentDraft')) {
        void dialog.warning({
          icon: Users,
          title: t('Morador por guardar'),
          message: t('Guarde ou cancele o morador que está a escrever antes de continuar.'),
        });
        return;
      }
      form.setValue(
        'rules',
        addCustomRule(form.getValues('rules'), form.getValues('ruleDraft') ?? ''),
      );
      form.setValue('ruleDraft', '');
    }
    if (fields) {
      const valid = await form.trigger(fields, { shouldFocus: true });
      if (!valid) return;
    }
    setStep((current) => Math.min(current + 1, TOTAL_STEPS));
  };

  const handleUseLocation = async () => {
    setLocating(true);
    try {
      const result = await getRoomLocation();
      if (!result.ok) {
        if (result.reason === 'services-off') {
          void dialog.warning({
            icon: MapPinOff,
            title: t('Localização desligada no iPhone'),
            message: t(
              'Ative em Definições › Privacidade e segurança › Serviços de localização e tente de novo. Também pode escrever a cidade e a zona à mão.',
            ),
          });
        } else if (result.reason === 'denied') {
          void dialog.permission({
            icon: MapPinOff,
            title: t('Sem acesso à localização'),
            message: t(
              'Ative a localização para a Agyliza nas Definições, ou escolha a cidade e a zona à mão.',
            ),
          });
        } else {
          void dialog.error({
            icon: MapPinOff,
            title: t('Não foi possível obter a localização'),
            message: t('Tente de novo junto a uma janela ou escolha a cidade e a zona à mão.'),
          });
        }
        return;
      }

      form.setValue(
        'approxLocation',
        { lat: result.lat, lng: result.lng },
        { shouldDirty: true, shouldValidate: true },
      );
      // Preenche só o que ainda está vazio; o senhorio pode corrigir.
      const { city, area } = form.getValues();
      if (result.city && !city.trim()) {
        form.setValue('city', result.city, { shouldDirty: true, shouldValidate: true });
      }
      if (result.area && !area.trim()) {
        form.setValue('area', result.area, { shouldDirty: true, shouldValidate: true });
      }
    } finally {
      setLocating(false);
    }
  };

  const handleDiscard = async () => {
    const result = await dialog.confirm({
      icon: FilePen,
      title: t('Descartar rascunho?'),
      message: t('Vai perder as alterações que ainda não publicou.'),
      confirmLabel: t('Descartar'),
      destructive: true,
    });
    if (!result.ok) return;

    // Evita que o reset do formulário volte a gravar o rascunho que acabámos
    // de apagar (o watch dispara logo a seguir).
    suppressSave.current = true;
    if (saveTimer.current) clearTimeout(saveTimer.current);

    clearDraft(draftKey);
    const values =
      initialValues.current ?? (room ? roomToPublishValues(room) : emptyPublishValues());
    form.reset(values);
    setStep(1);

    setTimeout(() => {
      suppressSave.current = false;
    }, 600);
  };

  const handlePublish = async () => {
    if (!user || profile?.accountType !== 'landlord' || publishing) return;

    const valid = await form.trigger(undefined, { shouldFocus: true });
    if (!valid) {
      const firstInvalid = [1, 2, 3, 4].find((index) =>
        STEP_FIELDS[index].some((field) => !!form.formState.errors[field]),
      );
      if (firstInvalid) setStep(firstInvalid);
      return;
    }

    // Sem rede: não começa o envio (as fotos e a escrita falhariam a meio).
    if (!onlineManager.isOnline()) {
      void dialog.offline(() => void handlePublish());
      return;
    }

    const values = form.getValues();
    const controller = new AbortController();
    const loading = dialog.loading({
      title: roomId ? t('A guardar alterações…') : t('A publicar quarto…'),
      message: t('A enviar fotos…'),
      progress: 0,
      cancelLabel: t('Cancelar envio'),
      onCancel: () => controller.abort(),
    });
    setPublishing(true);

    try {
      const photos = await uploadRoomPhotos(user.uid, values.photos, {
        signal: controller.signal,
        onProgress: (progress) => loading.update({ progress }),
        onUploaded: (photoId, uploaded) => {
          const current = form.getValues('photos');
          form.setValue(
            'photos',
            current.map((photo) =>
              photo.id === photoId
                ? {
                    ...photo,
                    publicId: uploaded.publicId,
                    url: uploaded.url,
                    thumbUrl: uploaded.thumbUrl,
                    uri: uploaded.url,
                  }
                : photo,
            ),
            { shouldDirty: true },
          );
        },
      });
      if (controller.signal.aborted) throw new Error('cancelled');

      loading.update({ message: t('A guardar o anúncio…'), progress: 1 });
      const saved = await publish.mutateAsync({
        roomId: roomId || undefined,
        ownerId: user.uid,
        owner: {
          name: profile.name,
          photoURL: profile.photoURL ?? null,
          ownerType: profile.landlordType,
        },
        form: values,
        photos,
      });

      published.current = true;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      clearDraft(draftKey);
      loading.close();

      const viewRoom = await dialog.success({
        icon: House,
        title: roomId ? t('Quarto atualizado') : t('Quarto publicado'),
        message: roomId
          ? t('As alterações ao seu anúncio já estão visíveis.')
          : t('O seu anúncio já está visível na pesquisa.'),
        primaryLabel: t('Ver anúncio'),
        secondaryLabel: t('Os meus quartos'),
      });
      if (viewRoom) {
        router.replace({ pathname: '/room/[id]', params: { id: saved.id } });
      } else {
        router.replace('/my-rooms');
      }
    } catch (error) {
      loading.close();
      if (isCancelledError(error) || controller.signal.aborted) {
        toast.info(t('Envio cancelado'), t('As fotos já enviadas ficam guardadas no rascunho.'));
        return;
      }
      void dialog.fromError(error, {
        title: t('Não foi possível publicar'),
        onRetry: () => void handlePublish(),
      });
    } finally {
      setPublishing(false);
    }
  };

  if (!ready || profileLoading) {
    return (
      <DetailLoading queries={roomId ? [roomQuery] : []}>
        <VStack className="gap-6 px-6" style={{ paddingTop: insets.top + 80 }}>
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </VStack>
      </DetailLoading>
    );
  }

  if (roomId && !roomLoading && (!room || notOwner)) {
    return (
      <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
        <Text bold size="lg" className="text-typography-900 text-center">
          {t('Quarto não encontrado')}
        </Text>
        <Text size="sm" className="text-typography-500 text-center">
          {t('Este quarto pode já não existir ou não lhe pertence.')}
        </Text>
        <Button onPress={() => router.back()} className="mt-2 h-12 rounded-2xl px-6">
          <ButtonText>{t('Voltar')}</ButtonText>
        </Button>
      </Box>
    );
  }

  return (
    <Box className="bg-background-0 flex-1">
      <HStack
        className="items-center justify-between px-4 py-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <HStack className="items-center gap-2">
          <Pressable onPress={goBack} disabled={publishing} className="-ml-2 p-2">
            <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
          </Pressable>
          <Text className="text-typography-500 text-sm">
            {t('Passo {{step}} de {{TOTAL_STEPS}}', { step, TOTAL_STEPS })}
          </Text>
        </HStack>
        <Pressable onPress={handleDiscard} disabled={publishing} className="p-2">
          <Text size="sm" className="text-typography-500">
            {t('Descartar rascunho')}
          </Text>
        </Pressable>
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
          pointerEvents={publishing ? 'none' : 'auto'}
        >
          <VStack className="gap-6 px-6 pt-4">
            {step === 1 ? <PhotosStep form={form} /> : null}
            {step === 2 ? <InfoStep form={form} /> : null}
            {step === 3 ? (
              <LocationStep
                form={form}
                locating={locating}
                gpsSet={gpsSet}
                onUseLocation={handleUseLocation}
              />
            ) : null}
            {step === 4 ? <DetailsStep form={form} /> : null}
            {step === 5 && user && profile?.accountType === 'landlord' ? (
              <ReviewStep
                form={form}
                room={room}
                owner={{
                  uid: user.uid,
                  name: profile.name,
                  photoURL: profile.photoURL ?? null,
                  ownerType: profile.landlordType,
                }}
                onEdit={setStep}
              />
            ) : null}
          </VStack>
        </ScrollView>

        <Box
          className="border-outline-100 border-t px-6 pt-4"
          style={{ paddingBottom: insets.bottom + 16 }}
        >
          {step === TOTAL_STEPS ? (
            <Button
              onPress={handlePublish}
              disabled={publishing || accessDenied}
              className="h-14 rounded-2xl"
            >
              {publishing ? <ButtonSpinner color="white" /> : null}
              <ButtonText>{roomId ? t('Guardar alterações') : t('Publicar')}</ButtonText>
            </Button>
          ) : (
            <Button onPress={goNext} disabled={accessDenied} className="h-14 rounded-2xl">
              <ButtonText>{t('Continuar')}</ButtonText>
            </Button>
          )}
        </Box>
      </KeyboardAvoidingView>
    </Box>
  );
}
