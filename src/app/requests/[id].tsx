import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CalendarClock,
  Check,
  ChevronLeft,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  User,
} from 'lucide-react-native';
import { useEffect } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppImage } from '@/components/feedback/AppImage';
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
import { useBooking, useMarkBookingSeen } from '@/features/bookings/hooks';
import { ensureConversation } from '@/features/conversations/api';
import { formatPrice } from '@/features/rooms/format';
import { useMyProfile } from '@/features/users/hooks';

function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <VStack className="border-outline-100 bg-background-0 gap-3 rounded-2xl border p-4">
      {children}
    </VStack>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <HStack className="items-center gap-3">
      <Icon as={icon} size="md" className="text-typography-400" />
      <VStack className="flex-1 gap-0.5">
        <Text size="xs" className="text-typography-400">
          {label}
        </Text>
        <Text className="text-typography-700">{value}</Text>
      </VStack>
    </HStack>
  );
}

function studentLabel(studentType: 'national' | 'international'): string {
  return studentType === 'international' ? 'Estudante internacional' : 'Estudante nacional';
}

export default function RequestDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: booking, isPending } = useBooking(id);
  const { mutate: markSeen } = useMarkBookingSeen();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();

  // Marca o pedido como visto quando o senhorio o abre.
  useEffect(() => {
    if (booking && booking.status === 'pending' && !booking.seenByLandlord) {
      markSeen({ bookingId: booking.id, viewer: 'landlord' });
    }
  }, [booking, markSeen]);

  const handleMessage = async () => {
    if (!booking || !user) return;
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
  };

  if (isPending) {
    return (
      <Box className="bg-background-0 flex-1">
        <VStack className="gap-6 px-6" style={{ paddingTop: insets.top + 64 }}>
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </VStack>
      </Box>
    );
  }

  if (!booking) {
    return (
      <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
        <Text bold size="lg" className="text-typography-900">
          Pedido não encontrado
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

  return (
    <Box className="bg-background-0 flex-1">
      <HStack
        className="border-outline-100 items-center gap-2 border-b px-4 py-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable onPress={() => router.back()} className="-ml-2 p-2">
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium">Pedido de reserva</Text>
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
              Estudante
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
                <Text size="sm" className="text-typography-500">
                  {studentLabel(booking.student.studentType)}
                  {booking.student.country ? ` · ${booking.student.country}` : ''}
                </Text>
              </VStack>
            </HStack>
          </SectionCard>

          {/* Pedido */}
          <SectionCard>
            <Text size="sm" className="text-typography-400">
              Pedido
            </Text>
            <InfoRow
              icon={CalendarClock}
              label="Data de entrada"
              value={booking.moveInDate.toLocaleDateString('pt-PT')}
            />
            <InfoRow
              icon={Clock}
              label="Duração"
              value={`${booking.durationMonths} ${booking.durationMonths === 1 ? 'mês' : 'meses'}`}
            />
            <InfoRow icon={Phone} label="Telemóvel" value={booking.phone} />
            <InfoRow
              icon={CalendarClock}
              label="Data do pedido"
              value={booking.createdAt.toLocaleDateString('pt-PT')}
            />
          </SectionCard>

          {/* Mensagem */}
          {booking.message ? (
            <SectionCard>
              <Text size="sm" className="text-typography-400">
                Mensagem para o senhorio
              </Text>
              <Text className="text-typography-700">{booking.message}</Text>
            </SectionCard>
          ) : null}

          {/* Decisão */}
          {booking.status !== 'pending' ? (
            <SectionCard>
              <Text size="sm" className="text-typography-400">
                Decisão
              </Text>
              <Text className="text-typography-700">
                {{
                  accepted: 'Aceite',
                  declined: 'Recusado',
                  cancelled: 'Cancelado pelo estudante',
                }[booking.status] ?? ''}{' '}
                a {booking.updatedAt.toLocaleDateString('pt-PT')}
              </Text>
              {booking.declineReason ? (
                <Text className="text-typography-500">{booking.declineReason}</Text>
              ) : null}
            </SectionCard>
          ) : null}

          {/* Pedido aceite: reservar as datas e/ou marcar o quarto como arrendado. */}
          {booking.status === 'accepted' && booking.landlordId === user?.uid ? (
            <AcceptedBookingActions booking={booking} />
          ) : null}
        </VStack>
      </ScrollView>

      {/* Botão fixo em baixo */}
      <Box
        className="border-outline-100 border-t px-6 pt-4"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <Button
          onPress={handleMessage}
          action="secondary"
          variant="outline"
          className="h-14 rounded-2xl"
        >
          <HStack className="items-center gap-2">
            <Icon as={MessageCircle} size="sm" className="text-typography-500" />
            <ButtonText>Conversar</ButtonText>
          </HStack>
        </Button>
      </Box>
    </Box>
  );
}
