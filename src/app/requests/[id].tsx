import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CalendarCheck,
  CalendarClock,
  Check,
  ChevronLeft,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  User,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { AppImage } from '@/components/feedback/AppImage';
import { DetailLoading } from '@/components/feedback/LoadFailedNotice';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser } from '@/features/auth/hooks';
import { AcceptedBookingActions } from '@/features/bookings/components/AcceptedBookingActions';
import { InfoRow, SectionCard } from '@/features/bookings/components/InfoCard';
import { StudentDetails } from '@/features/bookings/components/StudentDetails';
import { StudentLocation } from '@/features/bookings/components/StudentLocation';
import { VisitDialog } from '@/features/bookings/components/VisitDialog';
import { useBooking, useMarkBookingSeen, useStudentProfile } from '@/features/bookings/hooks';
import type { Booking } from '@/features/bookings/schemas';
import { formatVisit } from '@/features/bookings/visit';
import { ensureConversation } from '@/features/conversations/api';
import { declineReasonText } from '@/features/conversations/system-messages';
import { formatPrice } from '@/features/rooms/format';
import { useMyProfile } from '@/features/users/hooks';
import { locale, t } from '@/i18n';
import { isFinalError } from '@/lib/errors';

export default function RequestDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bookingQuery = useBooking(id);
  const { data: booking, error: bookingError } = bookingQuery;
  const { mutate: markSeen } = useMarkBookingSeen();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const { data: studentProfile } = useStudentProfile(booking?.studentId);

  const [visitTarget, setVisitTarget] = useState<Booking | null>(null);

  // Marca o pedido como visto quando o senhorio o abre.
  useEffect(() => {
    if (booking && booking.status === 'pending' && !booking.seenByLandlord) {
      markSeen({ bookingId: booking.id, viewer: 'landlord' });
    }
  }, [booking, markSeen]);

  const handleMessage = async () => {
    if (!booking || !user) return;
    try {
      const conversationId = await ensureConversation({
        roomId: booking.roomId,
        room: booking.room,
        owner: {
          uid: booking.landlordId,
          name: profile?.name ?? 'Senhorio',
          photoURL: profile?.photoURL ?? null,
        },
        tenant: {
          uid: booking.studentId,
          name: booking.student.name,
          photoURL: booking.student.photoURL ?? null,
        },
      });
      router.push(`/conversations/${conversationId}`);
    } catch (error) {
      void dialog.fromError(error, {
        title: t('Não foi possível abrir a conversa'),
        onRetry: () => void handleMessage(),
      });
    }
  };

  if (booking === undefined && !isFinalError(bookingError)) {
    return (
      <DetailLoading queries={[bookingQuery]}>
        <VStack className="gap-6 px-6" style={{ paddingTop: insets.top + 64 }}>
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </VStack>
      </DetailLoading>
    );
  }

  if (!booking) {
    return (
      <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
        <Text bold size="lg" className="text-typography-900">
          {t('Proposta não encontrada')}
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

  const pending = booking.status === 'pending';

  return (
    <Box className="bg-background-0 flex-1">
      <HStack
        className="border-outline-100 items-center gap-2 border-b px-4 py-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable onPress={() => router.back()} className="-ml-2 p-2">
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium">{t('Proposta de reserva')}</Text>
      </HStack>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <VStack className="gap-6 px-6 pt-4">
          {/* Quarto */}
          <VStack className="gap-4">
            <Box className="h-48 w-full overflow-hidden rounded-2xl">
              <AppImage source={booking.room.photo} />
            </Box>
            <HStack className="items-center justify-between gap-2">
              <HStack className="flex-1 items-center gap-2">
                <Icon as={Check} size="md" className="text-primary-600" />
                <Text bold size="xl" className="text-typography-900 flex-1" numberOfLines={1}>
                  {booking.room.title}
                </Text>
              </HStack>
              <Text bold className="text-typography-900">
                {formatPrice(booking.room.pricePerMonth)}
              </Text>
            </HStack>
            <HStack className="items-center gap-2">
              <Icon as={MapPin} size="md" className="text-typography-500" />
              <Text className="text-typography-500 flex-1">{booking.room.area}</Text>
            </HStack>
          </VStack>

          {/* Estudante */}
          <SectionCard>
            <Text size="sm" className="text-typography-400">
              {t('Estudante')}
            </Text>
            <HStack className="items-center gap-3">
              {booking.student.photoURL ? (
                <Image
                  source={{ uri: booking.student.photoURL }}
                  className="bg-primary-100 h-12 w-12 rounded-full"
                  contentFit="cover"
                />
              ) : (
                <Box className="bg-primary-100 h-12 w-12 items-center justify-center rounded-full">
                  <Icon as={User} size="lg" className="text-primary-600" />
                </Box>
              )}
              <VStack className="flex-1 gap-0.5">
                <Text bold className="text-typography-900">
                  {booking.student.name}
                </Text>
                <StudentLocation booking={booking} />
              </VStack>
            </HStack>
            <StudentDetails profile={studentProfile} />
          </SectionCard>

          {/* Estadia */}
          <SectionCard>
            <Text size="sm" className="text-typography-400">
              {t('Estadia pretendida')}
            </Text>
            <InfoRow
              icon={CalendarClock}
              label={t('Data de entrada')}
              value={booking.moveInDate.toLocaleDateString(locale())}
            />
            <InfoRow
              icon={Clock}
              label={t('Duração')}
              value={`${booking.durationMonths} ${booking.durationMonths === 1 ? t('mês') : t('meses')}`}
            />
            <InfoRow icon={Phone} label={t('Telemóvel')} value={booking.phone} />
            <InfoRow
              icon={CalendarClock}
              label={t('Proposta enviada a')}
              value={booking.createdAt.toLocaleDateString(locale())}
            />
          </SectionCard>

          {/* Mensagem */}
          {booking.message ? (
            <SectionCard>
              <Text size="sm" className="text-typography-400">
                {t('Mensagem para o senhorio')}
              </Text>
              <Text className="text-typography-700">{booking.message}</Text>
            </SectionCard>
          ) : null}

          {/* Decisão */}
          {booking.status !== 'pending' ? (
            <SectionCard>
              <Text size="sm" className="text-typography-400">
                {t('Decisão')}
              </Text>
              <Text className="text-typography-700">
                {{
                  accepted: t('Proposta aceite'),
                  declined: t('Proposta recusada'),
                  cancelled: t('Proposta cancelada pelo estudante'),
                }[booking.status] ?? ''}{' '}
                {t('a {{date}}', { date: booking.updatedAt.toLocaleDateString(locale()) })}
              </Text>
              {booking.status === 'accepted' && booking.visitAt ? (
                <InfoRow
                  icon={CalendarCheck}
                  label={t('Visita')}
                  value={formatVisit(booking.visitAt)}
                />
              ) : null}
              {booking.declineReason ? (
                <Text className="text-typography-500">
                  {declineReasonText(booking.declineReason)}
                </Text>
              ) : null}
            </SectionCard>
          ) : null}

          {/* Proposta aceite: mudar a visita e o estado do quarto. */}
          {booking.status === 'accepted' && booking.landlordId === user?.uid ? (
            <AcceptedBookingActions booking={booking} onSchedule={() => setVisitTarget(booking)} />
          ) : null}
        </VStack>
      </ScrollView>

      {/* Botão fixo em baixo */}
      <Box
        className="border-outline-100 border-t px-6 pt-4"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <HStack className="gap-3">
          <Button
            onPress={handleMessage}
            action="secondary"
            variant="outline"
            className="h-14 flex-1 rounded-2xl"
          >
            <HStack className="items-center gap-2">
              <Icon as={MessageCircle} size="sm" className="text-typography-500" />
              <ButtonText>{t('Conversar')}</ButtonText>
            </HStack>
          </Button>
          {pending && booking.landlordId === user?.uid ? (
            <Button onPress={() => setVisitTarget(booking)} className="h-14 flex-1 rounded-2xl">
              <HStack className="items-center gap-2">
                <Icon as={CalendarCheck} size="sm" className="text-typography-0" />
                <ButtonText>{t('Aceitar')}</ButtonText>
              </HStack>
            </Button>
          ) : null}
        </HStack>
      </Box>

      <VisitDialog target={visitTarget} onClose={() => setVisitTarget(null)} />
    </Box>
  );
}
