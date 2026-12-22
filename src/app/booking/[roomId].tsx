import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  CalendarCheck,
  CalendarClock,
  CalendarX,
  ChevronDown,
  CircleCheck,
  MapPin,
  Send,
} from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dialog } from '@/components/dialog';
import { AppImage } from '@/components/feedback/AppImage';
import { Skeleton } from '@/components/feedback/Skeleton';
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
import { ensureEmailVerified } from '@/features/auth/email-verification';
import { useAuthUser } from '@/features/auth/hooks';
import { DateField } from '@/features/bookings/components/DateField';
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
import { formatPrice, photoSource } from '@/features/rooms/format';
import { useRoom } from '@/features/rooms/hooks';
import { useMyProfile } from '@/features/users/hooks';
import { SHADOW } from '@/lib/shadows';

const DATE_FORMAT = new Intl.DateTimeFormat('pt-PT', {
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
  const { data: room, isPending, isError } = useRoom(roomId);
  const createBooking = useCreateBooking();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const { booking: activeBooking, isPending: activePending } = useMyActiveBooking(roomId);

  const [durationOpen, setDurationOpen] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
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

  // Datas já reservadas neste quarto e a escolhida agora: se chocarem, sugere
  // a primeira data livre (o servidor também recusa pedidos sobrepostos).
  const reserved = upcomingPeriods(room?.reservedPeriods ?? []);
  const moveInDate = watch('moveInDate');
  const durationMonths = watch('durationMonths');
  const conflict = conflictingPeriod(bookingPeriod(moveInDate, durationMonths), reserved);
  const suggestion = conflict ? suggestMoveInDate(moveInDate, durationMonths, reserved) : null;

  const onSubmit = async (data: BookingRequest) => {
    if (!room || checkingEmail || conflict) return;

    setCheckingEmail(true);
    const verified = await ensureEmailVerified('pedir uma reserva');
    setCheckingEmail(false);
    if (!verified) return;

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
            title: 'Pedido enviado',
            message:
              'O seu pedido foi enviado ao senhorio. Vai receber uma resposta em breve por mensagem.',
            primaryLabel: 'Ver as minhas reservas',
            secondaryLabel: 'Voltar ao início',
          });
          router.replace(toBookings ? '/my-bookings' : '/');
        },
        onError: (error) =>
          void dialog.fromError(error, {
            title: 'Não foi possível enviar o pedido',
            onRetry: () => void onSubmit(data),
          }),
      },
    );
  };

  const sending = checkingEmail || createBooking.isPending;

  if (isPending || activePending) {
    return <BookingSkeleton />;
  }

  if (isError || !room) {
    return (
      <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
        <Text bold size="lg" className="text-typography-900">
          Quarto não encontrado
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="bg-primary-500 mt-2 rounded-2xl px-6 py-3"
        >
          <Text bold className="text-typography-0">
            Voltar
          </Text>
        </Pressable>
      </Box>
    );
  }

  // Só estudantes pedem reserva; um senhorio nunca pede o próprio quarto
  // (as regras do Firestore recusam os dois casos).
  const isOwnRoom = room.ownerId === user?.uid;
  const isLandlord = profile?.accountType === 'landlord';
  if (isOwnRoom || isLandlord) {
    return (
      <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
        <Text bold size="lg" className="text-typography-900 text-center">
          {isOwnRoom ? 'Não pode pedir o seu próprio quarto' : 'Só estudantes podem pedir reserva'}
        </Text>
        <Text size="sm" className="text-typography-500 text-center">
          {isOwnRoom
            ? 'Este quarto é seu, por isso não pode enviar um pedido de reserva.'
            : 'Esta conta é de senhorio. Para pedir um quarto precisa de uma conta de estudante.'}
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="bg-primary-500 mt-2 rounded-2xl px-6 py-3"
        >
          <Text bold className="text-typography-0">
            Voltar
          </Text>
        </Pressable>
      </Box>
    );
  }

  // Um pedido de cada vez por quarto: para pedir outra data, cancela o atual.
  if (activeBooking) {
    return (
      <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
        <Box className="bg-primary-50 h-14 w-14 items-center justify-center rounded-full">
          <Icon as={CalendarCheck} size="xl" className="text-primary-600" />
        </Box>
        <Text bold size="lg" className="text-typography-900 text-center">
          Já tem um pedido para este quarto
        </Text>
        <Text size="sm" className="text-typography-500 text-center">
          {`Pediu a entrada a ${formatDay(activeBooking.moveInDate)}. Para escolher outra data, cancele este pedido em "As minhas reservas" e faça um novo.`}
        </Text>
        <Button
          onPress={() => router.replace('/my-bookings')}
          className="mt-2 h-12 rounded-2xl px-6"
        >
          <ButtonText>Ver as minhas reservas</ButtonText>
        </Button>
      </Box>
    );
  }

  return (
    <Box className="bg-background-0 flex-1">
      <HStack className="items-center gap-2 px-4 py-3" style={{ paddingTop: insets.top + 8 }}>
        <Pressable onPress={() => router.back()} className="-ml-2 p-2">
          <Icon as={ArrowLeft} size="md" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium">Confirmar reserva</Text>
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

            {/* Formulário */}
            <VStack className="gap-5">
              <HStack className="items-start gap-4">
                <Controller
                  control={control}
                  name="moveInDate"
                  render={({ field }) => (
                    <Box className="flex-1">
                      <Text size="sm" className="text-typography-400 mb-2">
                        Data de entrada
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
                        Duração
                      </Text>
                      <Box className="relative">
                        <Pressable
                          onPress={() => setDurationOpen((v) => !v)}
                          className="border-outline-100 bg-background-0 h-14 flex-row items-center justify-between rounded-lg border px-4"
                        >
                          <HStack className="items-center gap-2">
                            <Icon as={CalendarClock} size="sm" className="text-typography-400" />
                            <Text className="text-typography-700">
                              {field.value} {field.value === 1 ? 'mês' : 'meses'}
                            </Text>
                          </HStack>
                          <Icon as={ChevronDown} size="sm" className="text-typography-400" />
                        </Pressable>
                        {durationOpen && (
                          <Box
                            style={SHADOW.soft2}
                            className="border-outline-100 bg-background-0 absolute top-full right-0 left-0 z-30 mt-1 rounded-lg border"
                          >
                            {DURATION_OPTIONS.map((m) => (
                              <Pressable
                                key={m}
                                onPress={() => {
                                  field.onChange(m);
                                  setDurationOpen(false);
                                }}
                                className="px-4 py-3"
                              >
                                <Text className="text-typography-700">
                                  {m} {m === 1 ? 'mês' : 'meses'}
                                </Text>
                              </Pressable>
                            ))}
                          </Box>
                        )}
                      </Box>
                    </Box>
                  )}
                />
              </HStack>

              {reserved.length > 0 && (
                <VStack className="bg-background-50 gap-2 rounded-2xl p-4">
                  <HStack className="items-center gap-2">
                    <Icon as={CalendarX} size="sm" className="text-typography-500" />
                    <Text size="sm" className="text-typography-700 font-body-medium">
                      Datas já reservadas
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
                    {`Estas datas chocam com uma reserva (${formatDay(conflict.start)} – ${formatDay(conflict.end)}). A primeira data livre para ${durationMonths} ${durationMonths === 1 ? 'mês' : 'meses'} é ${formatDay(suggestion)}.`}
                  </Text>
                  <Button
                    variant="outline"
                    onPress={() => setValue('moveInDate', suggestion, { shouldValidate: true })}
                    className="h-12 self-start rounded-2xl px-6"
                  >
                    <ButtonText>{`Entrar a ${formatDay(suggestion)}`}</ButtonText>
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
                        Nome completo
                      </FormControlLabelText>
                    </FormControlLabel>
                    <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
                      <InputField
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        placeholder="ex: João Silva"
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
                  <FormControl isInvalid={!!errors.phone}>
                    <FormControlLabel>
                      <FormControlLabelText className="text-typography-400 font-body text-sm">
                        Telemóvel
                      </FormControlLabelText>
                    </FormControlLabel>
                    <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
                      <InputField
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        placeholder="+351 912 345 678"
                        keyboardType="phone-pad"
                        className="placeholder:text-typography-400"
                      />
                    </Input>
                    <FormControlError>
                      <FormControlErrorText>{errors.phone?.message}</FormControlErrorText>
                    </FormControlError>
                  </FormControl>
                )}
              />

              <Controller
                control={control}
                name="message"
                render={({ field: { onChange, onBlur, value } }) => (
                  <FormControl isInvalid={!!errors.message}>
                    <FormControlLabel>
                      <FormControlLabelText className="text-typography-400 font-body text-sm">
                        Mensagem para o senhorio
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
                        placeholder="Escreva aqui..."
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
            <ButtonText>Enviar pedido</ButtonText>
          </Button>
        </Box>
      </KeyboardAvoidingView>
    </Box>
  );
}
