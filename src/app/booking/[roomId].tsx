import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CalendarCheck,
  CalendarClock,
  CalendarX,
  ChevronDown,
  ChevronLeft,
  CircleCheck,
  MapPin,
  Send,
  User,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { AppImage } from '@/components/feedback/AppImage';
import { DetailLoading } from '@/components/feedback/LoadFailedNotice';
import { Skeleton } from '@/components/feedback/Skeleton';
import { DropdownMenu, type MenuAnchor } from '@/components/menu/DropdownMenu';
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
import { useAuthUser } from '@/features/auth/hooks';
import { DateField } from '@/features/bookings/components/DateField';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import { StudentDetails } from '@/features/bookings/components/StudentDetails';
import { useCreateBooking, useMyActiveBooking } from '@/features/bookings/hooks';
import {
  bookingPeriod,
  conflictingPeriod,
  suggestMoveInDate,
  upcomingPeriods,
} from '@/features/bookings/periods';
import {
  type BookingRequest,
  bookingRequestSchema,
  DURATION_OPTIONS,
} from '@/features/bookings/schemas';
import { usePreferences } from '@/features/match/hooks';
import { PhoneField } from '@/features/phone/PhoneField';
import { formatPrice, photoSource } from '@/features/rooms/format';
import { useRoom } from '@/features/rooms/hooks';
import { useMyProfile } from '@/features/users/hooks';
import { locale, t } from '@/i18n';
import { isFinalError } from '@/lib/errors';

const DATE_FORMAT = new Intl.DateTimeFormat(locale(), {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const formatDay = (date: Date) => DATE_FORMAT.format(date);

function BookingSkeleton() {
  const insets = useSafeAreaInsets();
  return (
    <Box className="bg-background-0 flex-1">
      <VStack className="gap-6 px-6 pt-4" style={{ paddingTop: insets.top + 64 }}>
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </VStack>
    </Box>
  );
}

export default function BookingScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const roomQuery = useRoom(roomId);
  const { data: room, error: roomError } = roomQuery;
  const createBooking = useCreateBooking();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const { booking: activeBooking, isPending: activePending } = useMyActiveBooking(roomId);

  const [durationOpen, setDurationOpen] = useState(false);
  const durationAnchor = useRef<MenuAnchor>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, dirtyFields },
  } = useForm<BookingRequest>({
    resolver: zodResolver(bookingRequestSchema),
    defaultValues: {
      roomId: roomId ?? '',
      moveInDate: new Date(),
      durationMonths: 6,
      fullName: user?.displayName ?? '',
      phone: '',
      message: '',
    },
  });

  // Quem já disse o que procura não repete a data nem a duração.
  const { data: prefs } = usePreferences();
  const { moveInDate: dateTouched, durationMonths: durationTouched } = dirtyFields;
  useEffect(() => {
    if (!prefs) return;
    if (!dateTouched && prefs.moveInDate > new Date()) setValue('moveInDate', prefs.moveInDate);
    if (!durationTouched) setValue('durationMonths', prefs.durationMonths);
  }, [prefs, dateTouched, durationTouched, setValue]);

  // Datas já reservadas neste quarto e a escolhida agora: se chocarem, sugere
  // a primeira data livre (o servidor também recusa pedidos sobrepostos).
  const reserved = upcomingPeriods(room?.reservedPeriods ?? []);
  const moveInDate = watch('moveInDate');
  const durationMonths = watch('durationMonths');
  const conflict = conflictingPeriod(bookingPeriod(moveInDate, durationMonths), reserved);
  const suggestion = conflict ? suggestMoveInDate(moveInDate, durationMonths, reserved) : null;

  const onSubmit = async (data: BookingRequest) => {
    if (!room || conflict) return;

    createBooking.mutate(
      {
        room,
        moveInDate: data.moveInDate,
        durationMonths: data.durationMonths,
        fullName: data.fullName,
        phone: data.phone,
        message: data.message,
      },
      {
        onSuccess: async () => {
          const toBookings = await dialog.success({
            icon: Send,
            title: t('Proposta enviada'),
            message: t(
              'O senhorio já pode ver a sua proposta e o seu perfil. Se aceitar, recebe uma notificação com o dia da visita.',
            ),
            primaryLabel: t('Ver propostas'),
            secondaryLabel: t('Voltar ao início'),
          });
          router.replace(toBookings ? '/my-bookings' : '/');
        },
        onError: (error) =>
          void dialog.fromError(error, {
            title: t('Não foi possível enviar a proposta'),
            onRetry: () => void onSubmit(data),
          }),
      },
    );
  };

  const sending = createBooking.isPending;

  const student = profile?.accountType === 'student' ? profile : undefined;
  const location = [student?.city?.trim(), student?.country?.trim()].filter(Boolean).join(', ');
  const incomplete = !student?.university || !student.course || !student.aboutMe;

  if ((!room && !isFinalError(roomError)) || activePending) {
    return (
      <DetailLoading queries={[roomQuery]}>
        <BookingSkeleton />
      </DetailLoading>
    );
  }

  if (!room) {
    return (
      <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
        <Text bold size="lg" className="text-typography-900">
          {t('Quarto não encontrado')}
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="bg-primary-500 mt-2 rounded-2xl px-6 py-3"
        >
          <Text bold className="text-typography-0">
            {t('Voltar')}
          </Text>
        </Pressable>
      </Box>
    );
  }

  // Só estudantes enviam propostas; um senhorio nunca as envia para o próprio quarto
  // (as regras do Firestore recusam os dois casos).
  const isOwnRoom = room.ownerId === user?.uid;
  const isLandlord = profile?.accountType === 'landlord';
  if (isOwnRoom || isLandlord) {
    return (
      <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
        <Text bold size="lg" className="text-typography-900 text-center">
          {isOwnRoom ? t('Este quarto é seu') : t('Só estudantes podem enviar propostas')}
        </Text>
        <Text size="sm" className="text-typography-500 text-center">
          {isOwnRoom
            ? t('Não pode enviar uma proposta para o seu próprio quarto.')
            : t(
                'Esta conta é de senhorio. Para enviar uma proposta precisa de uma conta de estudante.',
              )}
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="bg-primary-500 mt-2 rounded-2xl px-6 py-3"
        >
          <Text bold className="text-typography-0">
            {t('Voltar')}
          </Text>
        </Pressable>
      </Box>
    );
  }

  // Um envio de cada vez por quarto: para outra data, cancela o atual.
  if (activeBooking) {
    return (
      <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
        <Box className="bg-primary-50 h-14 w-14 items-center justify-center rounded-full">
          <Icon as={CalendarCheck} size="xl" className="text-primary-600" />
        </Box>
        <Text bold size="lg" className="text-typography-900 text-center">
          {t('Já enviou uma proposta para este quarto')}
        </Text>
        <Text size="sm" className="text-typography-500 text-center">
          {t(
            'Indicou a entrada a {{moveInDate}}. Para escolher outra data, cancele esta em "Propostas de reserva" e envie uma nova.',
            { moveInDate: formatDay(activeBooking.moveInDate) },
          )}
        </Text>
        <Button
          onPress={() => router.replace('/my-bookings')}
          className="mt-2 h-12 rounded-2xl px-6"
        >
          <ButtonText>{t('Ver propostas')}</ButtonText>
        </Button>
      </Box>
    );
  }

  return (
    <Box className="bg-background-0 flex-1">
      <HStack className="items-center gap-2 px-4 py-3" style={{ paddingTop: insets.top + 8 }}>
        <Pressable onPress={() => router.back()} className="-ml-2 p-2">
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium">{t('Proposta de reserva')}</Text>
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
        >
          <VStack className="gap-6 px-6 pt-4">
            {/* Topo do quarto */}
            <VStack className="gap-4">
              <Box className="h-48 w-full overflow-hidden rounded-2xl">
                <AppImage source={photoSource(room.photos[0], 'full')} />
              </Box>
              <HStack className="items-center justify-between gap-2">
                <HStack className="flex-1 items-center gap-2">
                  <Icon as={CircleCheck} size="md" className="text-primary-600" />
                  <Text bold size="xl" className="text-typography-900 flex-1" numberOfLines={1}>
                    {room.title}
                  </Text>
                </HStack>
                <Text bold className="text-typography-900">
                  {formatPrice(room.pricePerMonth)}
                </Text>
              </HStack>
              <HStack className="items-center gap-2">
                <Icon as={MapPin} size="md" className="text-typography-500" />
                <Text className="text-typography-500 flex-1">{room.area}</Text>
              </HStack>
              <Text className="text-typography-500" numberOfLines={3}>
                {room.description}
              </Text>
            </VStack>

            {/* O que o senhorio vai ver */}
            <SectionCard>
              <HStack className="items-center justify-between gap-2">
                <Text size="sm" className="text-typography-400">
                  {t('O perfil que o senhorio vai ver')}
                </Text>
                <Pressable
                  onPress={() => router.push('/profile/edit')}
                  accessibilityRole="button"
                  className="py-1"
                >
                  <Text size="sm" className="text-primary-600 font-body-medium">
                    {t('Editar')}
                  </Text>
                </Pressable>
              </HStack>
              <HStack className="items-center gap-3">
                <Box className="bg-primary-100 h-12 w-12 items-center justify-center overflow-hidden rounded-full">
                  {profile?.photoURL ? (
                    <AppImage source={profile.photoURL} />
                  ) : (
                    <Icon as={User} size="lg" className="text-primary-600" />
                  )}
                </Box>
                <VStack className="flex-1 gap-0.5">
                  <Text bold className="text-typography-900">
                    {profile?.name ?? user?.displayName ?? ''}
                  </Text>
                  {location ? (
                    <Text size="sm" className="text-typography-500" numberOfLines={1}>
                      {location}
                    </Text>
                  ) : null}
                </VStack>
              </HStack>
              <StudentDetails profile={profile} />
              {incomplete ? (
                <Text size="sm" className="text-typography-400">
                  {t(
                    'Com a universidade, o curso e uma apresentação, o senhorio fica a conhecê-lo melhor.',
                  )}
                </Text>
              ) : null}
            </SectionCard>

            {/* Formulário */}
            <VStack className="gap-5">
              <HStack className="items-start gap-4">
                <Controller
                  control={control}
                  name="moveInDate"
                  render={({ field }) => (
                    <Box className="flex-1">
                      <Text size="sm" className="text-typography-400 mb-2">
                        {t('Data de entrada')}
                      </Text>
                      <DateField value={field.value} onChange={field.onChange} />
                    </Box>
                  )}
                />

                <Controller
                  control={control}
                  name="durationMonths"
                  render={({ field }) => (
                    <Box className="flex-1">
                      <Text size="sm" className="text-typography-400 mb-2">
                        {t('Duração')}
                      </Text>
                      <View ref={durationAnchor} collapsable={false}>
                        <Pressable
                          onPress={() => setDurationOpen((v) => !v)}
                          className="border-outline-100 bg-background-0 h-14 flex-row items-center justify-between rounded-lg border px-4"
                        >
                          <HStack className="items-center gap-2">
                            <Icon as={CalendarClock} size="sm" className="text-typography-400" />
                            <Text className="text-typography-700">
                              {field.value} {field.value === 1 ? t('mês') : t('meses')}
                            </Text>
                          </HStack>
                          <Icon as={ChevronDown} size="sm" className="text-typography-400" />
                        </Pressable>
                      </View>
                      <DropdownMenu
                        isOpen={durationOpen}
                        onClose={() => setDurationOpen(false)}
                        anchorRef={durationAnchor}
                        options={DURATION_OPTIONS.map((m) => ({
                          key: m,
                          label: t('{{m}} meses', { m }),
                        }))}
                        selected={field.value}
                        onSelect={field.onChange}
                        align="left"
                        matchAnchorWidth
                      />
                    </Box>
                  )}
                />
              </HStack>

              {reserved.length > 0 && (
                <VStack className="bg-background-50 gap-2 rounded-2xl p-4">
                  <HStack className="items-center gap-2">
                    <Icon as={CalendarX} size="sm" className="text-typography-500" />
                    <Text size="sm" className="text-typography-700 font-body-medium">
                      {t('Datas já reservadas')}
                    </Text>
                  </HStack>
                  {reserved.map((period) => (
                    <Text key={period.start.getTime()} size="sm" className="text-typography-500">
                      {`${formatDay(period.start)} – ${formatDay(period.end)}`}
                    </Text>
                  ))}
                </VStack>
              )}

              {conflict && suggestion && (
                <VStack className="bg-warning-50 gap-3 rounded-2xl p-4">
                  <Text size="sm" className="text-warning-700">
                    {t(
                      'Estas datas chocam com uma reserva ({{start}} – {{end}}). A primeira data livre para {{durationMonths}} {{unit}} é {{suggestion}}.',
                      {
                        start: formatDay(conflict.start),
                        end: formatDay(conflict.end),
                        durationMonths,
                        unit: durationMonths === 1 ? t('mês') : t('meses'),
                        suggestion: formatDay(suggestion),
                      },
                    )}
                  </Text>
                  <Button
                    variant="outline"
                    onPress={() => setValue('moveInDate', suggestion, { shouldValidate: true })}
                    className="h-12 self-start rounded-2xl px-6"
                  >
                    <ButtonText>
                      {t('Entrar a {{suggestion}}', { suggestion: formatDay(suggestion) })}
                    </ButtonText>
                  </Button>
                </VStack>
              )}

              <Controller
                control={control}
                name="fullName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <FormControl isInvalid={!!errors.fullName}>
                    <FormControlLabel>
                      <FormControlLabelText className="text-typography-400 font-body text-sm">
                        {t('Nome completo')}
                      </FormControlLabelText>
                    </FormControlLabel>
                    <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
                      <InputField
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        placeholder={t('ex: João Silva')}
                        autoCapitalize="words"
                        className="placeholder:text-typography-400"
                      />
                    </Input>
                    <FormControlError>
                      <FormControlErrorText>{errors.fullName?.message}</FormControlErrorText>
                    </FormControlError>
                  </FormControl>
                )}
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

              <Controller
                control={control}
                name="message"
                render={({ field: { onChange, onBlur, value } }) => (
                  <FormControl isInvalid={!!errors.message}>
                    <FormControlLabel>
                      <FormControlLabelText className="text-typography-400 font-body text-sm">
                        {t('Mensagem para o senhorio')}
                      </FormControlLabelText>
                    </FormControlLabel>
                    <Input
                      size="md"
                      className="border-outline-100 bg-background-0 h-24 items-start rounded-lg py-3"
                    >
                      <InputField
                        value={value ?? ''}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        placeholder={t('Escreva aqui...')}
                        multiline
                        textAlignVertical="top"
                        className="placeholder:text-typography-400"
                      />
                    </Input>
                    <FormControlError>
                      <FormControlErrorText>{errors.message?.message}</FormControlErrorText>
                    </FormControlError>
                  </FormControl>
                )}
              />
            </VStack>
          </VStack>
        </ScrollView>

        <Box
          className="border-outline-100 border-t px-6 pt-4"
          style={{ paddingBottom: insets.bottom + 16 }}
        >
          <Button
            onPress={() => handleSubmit(onSubmit)()}
            disabled={sending || !!conflict}
            className="h-14 rounded-2xl"
          >
            {sending && <ButtonSpinner color="white" />}
            <ButtonText>{t('Enviar proposta')}</ButtonText>
          </Button>
        </Box>
      </KeyboardAvoidingView>
    </Box>
  );
}
