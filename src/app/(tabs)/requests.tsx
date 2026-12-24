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
import { LoadFailedNotice } from '@/components/feedback/LoadFailedNotice';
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
import { VisitDialog } from '@/features/bookings/components/VisitDialog';
import {
  useDeclineBooking,
  useMarkBookingSeen,
  useReceivedRequests,
} from '@/features/bookings/hooks';
import type { Booking } from '@/features/bookings/schemas';
import { ensureConversation } from '@/features/conversations/api';
import { declineReasonText } from '@/features/conversations/system-messages';
import { useMyProfile } from '@/features/users/hooks';
import { locale, t } from '@/i18n';
import { SHADOW } from '@/lib/shadows';

type Tab = 'pending' | 'accepted' | 'declined';

const TABS: { key: Tab; label: string }[] = [
  { key: 'pending', label: t('Pendentes') },
  { key: 'accepted', label: t('Aceites') },
  { key: 'declined', label: t('Recusadas') },
];

const EMPTY_LABELS: Record<Tab, { title: string; message: string }> = {
  pending: { title: t('Sem propostas pendentes'), message: t('As novas propostas aparecem aqui.') },
  accepted: {
    title: t('Sem propostas aceites'),
    message: t('As propostas que aceitar aparecem aqui.'),
  },
  declined: {
    title: t('Sem propostas recusadas'),
    message: t('As propostas que recusar aparecem aqui.'),
  },
};

function RequestCard({
  booking,
  onOpen,
  onSchedule,
  onDecline,
  onMessage,
  deciding,
}: {
  booking: Booking;
  onOpen: () => void;
  onSchedule: () => void;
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
                {t('Entrada a {{moveInDate}} · {{durationMonths}} {{unit}}', {
                  moveInDate: booking.moveInDate.toLocaleDateString(locale()),
                  durationMonths: booking.durationMonths,
                  unit: booking.durationMonths === 1 ? t('mês') : t('meses'),
                })}
              </Text>
            </HStack>
            {booking.message ? (
              <Text size="sm" className="text-typography-600" numberOfLines={2}>
                {booking.message}
              </Text>
            ) : null}
            {booking.status === 'declined' && booking.declineReason ? (
              <Text size="sm" className="text-typography-500" numberOfLines={2}>
                {t('Motivo: {{declineReason}}', {
                  declineReason: declineReasonText(booking.declineReason),
                })}
              </Text>
            ) : null}
          </VStack>
        </VStack>
      </Pressable>

      {pending ? (
        <Button onPress={onSchedule} disabled={deciding} className="h-12 rounded-2xl">
          <HStack className="items-center gap-2">
            <Icon as={CalendarCheck} size="sm" className="text-typography-0" />
            <ButtonText>{t('Aceitar e marcar visita')}</ButtonText>
          </HStack>
        </Button>
      ) : null}

      <HStack className="gap-3">
        {pending ? (
          <Button
            onPress={onDecline}
            action="negative"
            variant="outline"
            disabled={deciding}
            className="h-12 flex-1 rounded-2xl"
          >
            <ButtonText>{t('Recusar')}</ButtonText>
          </Button>
        ) : null}
        <Button
          onPress={onMessage}
          action="secondary"
          variant="outline"
          className="h-12 flex-1 rounded-2xl"
        >
          <HStack className="items-center gap-2">
            <Icon as={MessageCircle} size="sm" className="text-typography-500" />
            <ButtonText>{t('Conversar')}</ButtonText>
          </HStack>
        </Button>
      </HStack>

      {booking.status === 'accepted' ? (
        <AcceptedBookingActions booking={booking} onSchedule={onSchedule} />
      ) : null}
    </VStack>
  );
}

export default function RequestsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useFeedbackToast();
  const requestsQuery = useReceivedRequests();
  const { data: bookings } = requestsQuery;
  const declineBooking = useDeclineBooking();
  const { mutate: markSeen } = useMarkBookingSeen();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();

  const [tab, setTab] = useState<Tab>('pending');
  const [visitTarget, setVisitTarget] = useState<Booking | null>(null);
  const markedRef = useRef<Set<string>>(new Set());

  // Ao abrir a aba, marca as propostas pendentes como vistas (limpa o badge).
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
        title: t('Não foi possível abrir a conversa'),
        onRetry: () => void handleMessage(booking),
      });
    }
  };

  const decline = (booking: Booking, note?: string) => {
    declineBooking.mutate(
      { booking, note },
      {
        onSuccess: () =>
          toast.success(t('Proposta recusada'), t('O estudante foi notificado na conversa.')),
        onError: (error) =>
          void dialog.fromError(error, {
            title: t('Não foi possível recusar'),
            onRetry: () => decline(booking, note),
          }),
      },
    );
  };

  const handleDecline = async (booking: Booking) => {
    const r = await dialog.confirm({
      icon: CalendarX,
      title: t('Recusar proposta?'),
      message: t('Pode indicar o motivo ao estudante (opcional).'),
      confirmLabel: t('Recusar'),
      destructive: true,
      input: { placeholder: t('Motivo da recusa (opcional)') },
    });
    if (r.ok) decline(booking, r.text || undefined);
  };

  const tabsHeader = (
    <HStack className="bg-background-100 gap-1 rounded-2xl p-1">
      {TABS.map(({ key, label }) => {
        const active = tab === key;
        const count = (bookings ?? []).filter((b) => b.status === key).length;
        return (
          <Pressable
            key={key}
            onPress={() => setTab(key)}
            style={active ? SHADOW.soft1 : undefined}
            className={cn('flex-1 items-center rounded-xl py-2.5', active && 'bg-background-0')}
          >
            <Text
              size="sm"
              className={cn('text-typography-500', active && 'font-body-bold text-typography-900')}
            >
              {label} {count > 0 ? `(${count})` : ''}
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
          {t('Propostas de reserva')}
        </Text>
        {tabsHeader}
      </VStack>

      {!bookings ? (
        <VStack className="gap-6 px-6 pt-6">
          <LoadFailedNotice queries={[requestsQuery]} className="" />
          {[0, 1, 2].map((i) => (
            <BookingCardSkeleton key={i} />
          ))}
        </VStack>
      ) : (bookings ?? []).length === 0 ? (
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Box className="bg-primary-50 h-16 w-16 items-center justify-center rounded-full">
            <Icon as={Inbox} size="xl" className="text-primary-600" />
          </Box>
          <Text bold size="lg" className="text-typography-900 text-center">
            {t('Ainda não recebeu propostas')}
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            {t('As propostas dos estudantes interessados nos seus quartos vão aparecer aqui.')}
          </Text>
          <Button
            onPress={() => router.push('/(tabs)/my-rooms')}
            className="mt-2 h-12 rounded-2xl px-6"
          >
            <ButtonText>{t('Ver os meus quartos')}</ButtonText>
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
                onSchedule={() => setVisitTarget(item)}
                onDecline={() => handleDecline(item)}
                onMessage={() => handleMessage(item)}
                deciding={declineBooking.isPending}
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
      <VisitDialog target={visitTarget} onClose={() => setVisitTarget(null)} />
    </Box>
  );
}
