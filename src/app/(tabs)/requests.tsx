import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  CalendarCheck,
  CalendarClock,
  CalendarX,
  Inbox,
  MessageCircle,
  User,
} from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dialog } from '@/components/dialog';
import { AppImage } from '@/components/feedback/AppImage';
import { BookingCardSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { TAB_BAR_HEIGHT } from '@/components/navigation/TabBar';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser } from '@/features/auth/hooks';
import { AcceptedBookingActions } from '@/features/bookings/components/AcceptedBookingActions';
import { StudentLocation } from '@/features/bookings/components/StudentLocation';
import {
  useDecideBooking,
  useMarkBookingSeen,
  useReceivedRequests,
} from '@/features/bookings/hooks';
import type { Booking } from '@/features/bookings/schemas';
import { ensureConversation } from '@/features/conversations/api';
import { useUpdateRoomStatus } from '@/features/rooms/hooks';
import { useMyProfile } from '@/features/users/hooks';
import { SHADOW } from '@/lib/shadows';

type Tab = 'pending' | 'accepted' | 'declined';

const TABS: { key: Tab; label: string }[] = [
  { key: 'pending', label: 'Pendentes' },
  { key: 'accepted', label: 'Aceites' },
  { key: 'declined', label: 'Recusados' },
];

const EMPTY_LABELS: Record<Tab, { title: string; message: string }> = {
  pending: { title: 'Sem perfis pendentes', message: 'Os novos perfis aparecem aqui.' },
  accepted: { title: 'Sem perfis aceites', message: 'Os perfis que aceitar aparecem aqui.' },
  declined: { title: 'Sem perfis recusados', message: 'Os perfis que recusar aparecem aqui.' },
};

function RequestCard({
  booking,
  onOpen,
  onAccept,
  onDecline,
  onMessage,
  deciding,
}: {
  booking: Booking;
  onOpen: () => void;
  onAccept: () => void;
  onDecline: () => void;
  onMessage: () => void;
  deciding: boolean;
}) {
  const pending = booking.status === 'pending';
  return (
    <VStack className="gap-3">
      <Pressable onPress={onOpen}>
        <VStack className="gap-4">
          <Box className="bg-background-100 relative h-52 w-full overflow-hidden rounded-2xl">
            <AppImage source={booking.room.photo} />
            <Box className="border-outline-200 bg-background-0/80 absolute top-4 left-4 rounded-xl border px-4 py-3">
              <Text size="sm" bold className="text-primary-600">
                {booking.student.name}
              </Text>
            </Box>
          </Box>
          <VStack className="gap-2">
            <Text bold size="xl" className="text-typography-700" numberOfLines={1}>
              {booking.room.title}
            </Text>
            <HStack className="items-center gap-1">
              <Icon as={User} size="sm" className="text-typography-400" />
              <Text size="sm" className="text-typography-500">
                {booking.student.name}
              </Text>
            </HStack>
            <StudentLocation booking={booking} />
            <HStack className="items-center gap-1">
              <Icon as={CalendarClock} size="sm" className="text-typography-400" />
              <Text size="sm" className="text-typography-500">
                {`Entrada a ${booking.moveInDate.toLocaleDateString('pt-PT')} · ${booking.durationMonths} ${booking.durationMonths === 1 ? 'mês' : 'meses'}`}
              </Text>
            </HStack>
            {booking.message ? (
              <Text size="sm" className="text-typography-600" numberOfLines={2}>
                {booking.message}
              </Text>
            ) : null}
            {booking.status === 'declined' && booking.declineReason ? (
              <Text size="sm" className="text-typography-500" numberOfLines={2}>
                Motivo: {booking.declineReason}
              </Text>
            ) : null}
          </VStack>
        </VStack>
      </Pressable>

      <Button
        onPress={onMessage}
        action={pending ? 'primary' : 'secondary'}
        variant={pending ? 'solid' : 'outline'}
        className="h-12 rounded-2xl"
      >
        <HStack className="items-center gap-2">
          <Icon
            as={MessageCircle}
            size="sm"
            className={pending ? 'text-typography-0' : 'text-typography-500'}
          />
          <ButtonText>{pending ? 'Combinar visita' : 'Conversar'}</ButtonText>
        </HStack>
      </Button>

      {pending ? (
        <HStack className="gap-3">
          <Button
            onPress={onDecline}
            action="negative"
            variant="outline"
            disabled={deciding}
            className="h-12 flex-1 rounded-2xl"
          >
            <ButtonText>Recusar</ButtonText>
          </Button>
          <Button
            onPress={onAccept}
            variant="outline"
            disabled={deciding}
            className="h-12 flex-1 rounded-2xl"
          >
            <ButtonText>Aceitar</ButtonText>
          </Button>
        </HStack>
      ) : null}

      {booking.status === 'accepted' ? <AcceptedBookingActions booking={booking} /> : null}
    </VStack>
  );
}

export default function RequestsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useFeedbackToast();
  const { data: bookings, isPending, isError, refetch } = useReceivedRequests();
  const decideBooking = useDecideBooking();
  const updateRoomStatus = useUpdateRoomStatus();
  const { mutate: markSeen } = useMarkBookingSeen();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();

  const [tab, setTab] = useState<Tab>('pending');
  const markedRef = useRef<Set<string>>(new Set());

  // Ao abrir a aba, marca os perfis pendentes como vistos (limpa o badge).
  useFocusEffect(
    useCallback(() => {
      for (const b of bookings ?? []) {
        if (b.status === 'pending' && !b.seenByLandlord && !markedRef.current.has(b.id)) {
          markedRef.current.add(b.id);
          markSeen({ bookingId: b.id, viewer: 'landlord' });
        }
      }
    }, [bookings, markSeen]),
  );

  const list = (bookings ?? []).filter((b) => b.status === tab);

  const handleOpen = (booking: Booking) => {
    router.push(`/requests/${booking.id}`);
  };

  const handleMessage = async (booking: Booking) => {
    if (!user) return;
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
        title: 'Não foi possível abrir a conversa',
        onRetry: () => void handleMessage(booking),
      });
    }
  };

  // Quem é aceite fica com o quarto: sai da pesquisa e deixa de receber perfis.
  const markRented = (booking: Booking) => {
    updateRoomStatus.mutate(
      { roomId: booking.roomId, status: 'rented' },
      {
        onSuccess: () =>
          void dialog.success({
            icon: CalendarCheck,
            title: 'Perfil aceite',
            message:
              'O estudante foi avisado e o quarto ficou como arrendado. Se mudar de ideias, pode voltar a abri-lo no separador "Aceites".',
          }),
        onError: (error) =>
          void dialog.fromError(error, {
            title: 'Perfil aceite, mas o quarto continua disponível',
            onRetry: () => markRented(booking),
          }),
      },
    );
  };

  const accept = (booking: Booking) => {
    decideBooking.mutate(
      { booking, status: 'accepted' },
      {
        onSuccess: () => markRented(booking),
        onError: (error) =>
          void dialog.fromError(error, {
            title: 'Não foi possível aceitar',
            onRetry: () => accept(booking),
          }),
      },
    );
  };

  const handleAccept = async (booking: Booking) => {
    const r = await dialog.confirm({
      icon: CalendarCheck,
      title: 'Aceitar este estudante?',
      message: `${booking.student.name} fica com ${booking.room.title} e o quarto passa a arrendado. O ideal é aceitar só depois da visita.`,
      confirmLabel: 'Aceitar',
    });
    if (r.ok) accept(booking);
  };

  const decline = (booking: Booking, note?: string) => {
    decideBooking.mutate(
      { booking, status: 'declined', note },
      {
        onSuccess: () =>
          toast.success('Perfil recusado', 'O estudante foi notificado na conversa.'),
        onError: (error) =>
          void dialog.fromError(error, {
            title: 'Não foi possível recusar',
            onRetry: () => decline(booking, note),
          }),
      },
    );
  };

  const handleDecline = async (booking: Booking) => {
    const r = await dialog.confirm({
      icon: CalendarX,
      title: 'Recusar perfil?',
      message: 'Pode indicar o motivo ao estudante (opcional).',
      confirmLabel: 'Recusar',
      destructive: true,
      input: { placeholder: 'Motivo da recusa (opcional)' },
    });
    if (r.ok) decline(booking, r.text || undefined);
  };

  const tabsHeader = (
    <HStack className="bg-background-100 gap-1 rounded-2xl p-1">
      {TABS.map((t) => {
        const active = tab === t.key;
        const count = (bookings ?? []).filter((b) => b.status === t.key).length;
        return (
          <Pressable
            key={t.key}
            onPress={() => setTab(t.key)}
            style={active ? SHADOW.soft1 : undefined}
            className={cn('flex-1 items-center rounded-xl py-2.5', active && 'bg-background-0')}
          >
            <Text
              size="sm"
              className={cn('text-typography-500', active && 'font-body-bold text-typography-900')}
            >
              {t.label} {count > 0 ? `(${count})` : ''}
            </Text>
          </Pressable>
        );
      })}
    </HStack>
  );

  return (
    <Box className="bg-background-0 flex-1">
      <VStack className="gap-4 px-6" style={{ paddingTop: insets.top + 12 }}>
        <Text size="2xl" bold className="text-typography-900">
          Perfis recebidos
        </Text>
        {tabsHeader}
      </VStack>

      {isPending ? (
        <VStack className="gap-6 px-6 pt-6">
          {[0, 1, 2].map((i) => (
            <BookingCardSkeleton key={i} />
          ))}
        </VStack>
      ) : isError && !bookings ? (
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Text bold size="lg" className="text-typography-900 text-center">
            Não foi possível carregar
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            Verifique a sua ligação e tente de novo.
          </Text>
          <Button onPress={() => refetch()} className="mt-2 h-12 rounded-2xl px-6">
            <ButtonText>Tentar de novo</ButtonText>
          </Button>
        </VStack>
      ) : (bookings ?? []).length === 0 ? (
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Box className="bg-primary-50 h-16 w-16 items-center justify-center rounded-full">
            <Icon as={Inbox} size="xl" className="text-primary-600" />
          </Box>
          <Text bold size="lg" className="text-typography-900 text-center">
            Ainda não recebeu perfis
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            Os perfis dos estudantes interessados nos seus quartos vão aparecer aqui.
          </Text>
          <Button
            onPress={() => router.push('/(tabs)/my-rooms')}
            className="mt-2 h-12 rounded-2xl px-6"
          >
            <ButtonText>Ver os meus quartos</ButtonText>
          </Button>
        </VStack>
      ) : (
        <FlashList
          data={list}
          renderItem={({ item }) => (
            <Box className="px-6 pb-6">
              <RequestCard
                booking={item}
                onOpen={() => handleOpen(item)}
                onAccept={() => handleAccept(item)}
                onDecline={() => handleDecline(item)}
                onMessage={() => handleMessage(item)}
                deciding={decideBooking.isPending || updateRoomStatus.isPending}
              />
            </Box>
          )}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <VStack className="items-center gap-2 px-8 pt-12">
              <Text bold className="text-typography-900 text-center">
                {EMPTY_LABELS[tab].title}
              </Text>
              <Text size="sm" className="text-typography-500 text-center">
                {EMPTY_LABELS[tab].message}
              </Text>
            </VStack>
          }
          contentContainerStyle={{
            paddingTop: 16,
            paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 16,
          }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </Box>
  );
}
