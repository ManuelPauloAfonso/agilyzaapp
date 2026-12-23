import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  CalendarCheck,
  CalendarX,
  ChevronLeft,
  ListFilter,
  MapPin,
  Search,
} from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { AppImage } from '@/components/feedback/AppImage';
import { BookingCardSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { DropdownMenu, type MenuAnchor } from '@/components/menu/DropdownMenu';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Input, InputField, InputIcon } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import {
  isActiveBooking,
  useCancelBooking,
  useMarkBookingSeen,
  useMyBookings,
} from '@/features/bookings/hooks';
import type { Booking } from '@/features/bookings/schemas';
import { formatVisit } from '@/features/bookings/visit';
import { formatPrice } from '@/features/rooms/format';

type StatusFilter = 'all' | Booking['status'];

const STATUS_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'pending', label: 'Pendentes' },
  { key: 'accepted', label: 'Aceites' },
  { key: 'declined', label: 'Recusadas' },
  { key: 'cancelled', label: 'Canceladas' },
];

function StatusBadge({ status, reserved }: { status: Booking['status']; reserved?: boolean }) {
  const config =
    status === 'accepted' && reserved
      ? { label: 'Reservado', bg: 'bg-primary-50', text: 'text-primary-700' }
      : {
          pending: { label: 'Pendente', bg: 'bg-warning-100', text: 'text-warning-700' },
          accepted: { label: 'Proposta aceite', bg: 'bg-success-100', text: 'text-success-700' },
          declined: { label: 'Recusada', bg: 'bg-error-100', text: 'text-error-700' },
          cancelled: { label: 'Cancelada', bg: 'bg-background-100', text: 'text-typography-500' },
        }[status];
  return (
    <Box className={cn('rounded-lg px-2 py-1', config.bg)}>
      <Text size="sm" className={cn('font-body-medium', config.text)}>
        {config.label}
      </Text>
    </Box>
  );
}

function BookingCard({
  booking,
  onPress,
  onCancel,
}: {
  booking: Booking;
  onPress: () => void;
  onCancel?: () => void;
}) {
  return (
    <VStack className="gap-2">
      <Pressable onPress={onPress}>
        <VStack className="gap-4">
          <Box className="bg-background-100 relative h-52 w-full overflow-hidden rounded-2xl">
            <AppImage source={booking.room.photo} />
            <Box className="border-outline-200 bg-background-0/80 absolute top-4 left-4 rounded-xl border px-4 py-3">
              <Text size="sm" bold className="text-primary-600">
                {formatPrice(booking.room.pricePerMonth)}
              </Text>
            </Box>
          </Box>
          <VStack className="gap-2">
            <Text bold size="xl" className="text-typography-700" numberOfLines={1}>
              {booking.room.title}
            </Text>
            <HStack className="items-center gap-2">
              <Icon as={MapPin} size="md" className="text-typography-500" />
              <Text size="sm" className="text-typography-500 flex-1" numberOfLines={1}>
                {booking.room.area}
              </Text>
            </HStack>
            <HStack className="items-center justify-between gap-2">
              <Text size="sm" className="text-typography-600 flex-1">
                {`Entrada a ${booking.moveInDate.toLocaleDateString('pt-PT')} · ${booking.durationMonths} ${booking.durationMonths === 1 ? 'mês' : 'meses'}`}
              </Text>
              <StatusBadge status={booking.status} reserved={booking.reserved} />
            </HStack>
            {booking.status === 'accepted' && booking.visitAt ? (
              <HStack className="items-center gap-2">
                <Icon as={CalendarCheck} size="md" className="text-success-700" />
                <Text size="sm" className="text-typography-700 font-body-medium flex-1">
                  {`Visita: ${formatVisit(booking.visitAt)}`}
                </Text>
              </HStack>
            ) : null}
          </VStack>
        </VStack>
      </Pressable>
      {isActiveBooking(booking) && onCancel ? (
        <Pressable onPress={onCancel} className="items-end py-1">
          <Text size="sm" className="text-error-600 font-body-medium">
            Cancelar proposta
          </Text>
        </Pressable>
      ) : null}
    </VStack>
  );
}

export default function MyBookingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useFeedbackToast();
  const { data: bookings, isPending, isError, refetch } = useMyBookings();
  const cancelBooking = useCancelBooking();
  const { mutate: markSeen } = useMarkBookingSeen();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const filterAnchor = useRef<MenuAnchor>(null);
  const markedRef = useRef<Set<string>>(new Set());

  // Ao abrir a página, marca as decisões por ver como vistas (limpa o badge).
  useFocusEffect(
    useCallback(() => {
      for (const b of bookings ?? []) {
        if (!b.seenByStudent && !markedRef.current.has(b.id)) {
          markedRef.current.add(b.id);
          markSeen({ bookingId: b.id, viewer: 'student' });
        }
      }
    }, [bookings, markSeen]),
  );

  const list = bookings ?? [];
  const filtered = list.filter((b) => {
    const matchesFilter = filter === 'all' || b.status === filter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || b.room.title.toLowerCase().includes(q) || b.room.area.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const handleCancel = async (booking: Booking) => {
    const r = await dialog.confirm({
      icon: CalendarX,
      title: 'Cancelar proposta?',
      message:
        booking.status === 'accepted'
          ? 'O senhorio já aceitou a sua proposta e será avisado de que desistiu.'
          : 'O senhorio deixa de contar consigo. Depois pode enviar uma nova proposta, com outra data.',
      confirmLabel: 'Cancelar proposta',
      destructive: true,
    });
    if (!r.ok) return;
    cancelBooking.mutate(booking.id, {
      onSuccess: () => {
        toast.success('Proposta cancelada');
      },
      onError: (error) => {
        void dialog.fromError(error, { title: 'Não foi possível cancelar' });
      },
    });
  };

  const header = (
    <HStack className="items-center gap-4 px-6 pt-2">
      <Input size="md" className="bg-background-200 h-14 flex-1 rounded-2xl px-4">
        <InputIcon as={Search} className="text-typography-500" />
        <InputField
          value={search}
          onChangeText={setSearch}
          placeholder="Pesquisar"
          className="placeholder:text-typography-500"
        />
      </Input>
      <View ref={filterAnchor} collapsable={false}>
        <Pressable
          onPress={() => setFilterOpen((v) => !v)}
          accessibilityLabel="Filtrar por estado"
          className="bg-primary-500 items-center justify-center rounded-2xl p-5"
        >
          <Icon as={ListFilter} size={20} className="text-typography-0" />
        </Pressable>
      </View>
      <DropdownMenu
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        anchorRef={filterAnchor}
        options={STATUS_OPTIONS}
        selected={filter}
        onSelect={setFilter}
      />
    </HStack>
  );

  return (
    <Box className="bg-background-0 flex-1">
      <HStack className="items-center gap-2 px-4 py-3" style={{ paddingTop: insets.top + 8 }}>
        <Pressable onPress={() => router.back()} className="-ml-2 p-2">
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium">Propostas de reserva</Text>
      </HStack>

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
      ) : list.length === 0 ? (
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Box className="bg-primary-50 h-16 w-16 items-center justify-center rounded-full">
            <Icon as={CalendarCheck} size="xl" className="text-primary-600" />
          </Box>
          <Text bold size="lg" className="text-typography-900 text-center">
            Ainda não enviou propostas
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            Explore os quartos disponíveis e envie uma proposta ao senhorio.
          </Text>
          <Button onPress={() => router.replace('/')} className="mt-2 h-12 rounded-2xl px-6">
            <ButtonText>Procurar quartos</ButtonText>
          </Button>
        </VStack>
      ) : (
        <FlashList
          data={filtered}
          renderItem={({ item }) => (
            <Box className="px-6 pb-6">
              <BookingCard
                booking={item}
                onPress={() => router.push(`/room/${item.roomId}`)}
                onCancel={() => handleCancel(item)}
              />
            </Box>
          )}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <VStack className="items-center gap-2 px-8 pt-12">
              <Text bold className="text-typography-900 text-center">
                Sem resultados
              </Text>
              <Text size="sm" className="text-typography-500 text-center">
                Não há propostas que correspondam à pesquisa.
              </Text>
            </VStack>
          }
          contentContainerStyle={{ paddingTop: 8, paddingBottom: insets.bottom + 16 }}
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        />
      )}
    </Box>
  );
}
