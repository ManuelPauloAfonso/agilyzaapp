import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import {
  CircleCheck,
  Eye,
  KeyRound,
  ListFilter,
  Pause,
  Pencil,
  Play,
  Trash2,
} from 'lucide-react-native';
import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { RoomCardSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { TAB_BAR_HEIGHT } from '@/components/navigation/TabBar';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/FadeInView';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { RoomCard } from '@/features/rooms/components/RoomCard';
import { useDeleteRoom, useMyRooms, useUpdateRoomStatus } from '@/features/rooms/hooks';
import type { Room } from '@/features/rooms/schemas';
import { waitForModalClose } from '@/lib/modal';
import { SHADOW } from '@/lib/shadows';

type StatusFilter = 'all' | 'available' | 'paused' | 'rented';

const STATUS_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'available', label: 'Disponíveis' },
  { key: 'paused', label: 'Pausados' },
  { key: 'rented', label: 'Arrendados' },
];

function ActionRow({
  icon,
  label,
  onPress,
  destructive,
}: {
  icon: React.ElementType;
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  return (
    <Pressable onPress={onPress} className="flex-row items-center gap-3 rounded-xl px-4 py-4">
      <Icon
        as={icon}
        size="md"
        className={destructive ? 'text-error-600' : 'text-typography-500'}
      />
      <Text className={destructive ? 'text-error-600 font-body-medium' : 'text-typography-700'}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function MyRoomsScreen() {
  const router = useRouter();
  const toast = useFeedbackToast();
  const insets = useSafeAreaInsets();
  const { data: rooms, isPending, isError, refetch } = useMyRooms();
  const updateStatus = useUpdateRoomStatus();
  const deleteRoom = useDeleteRoom();

  const [filter, setFilter] = useState<StatusFilter>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [selected, setSelected] = useState<Room | null>(null);

  const list = rooms ?? [];
  const filtered = list.filter((r) => filter === 'all' || r.status === filter);

  const closeSheet = () => setSelected(null);

  const handleView = async () => {
    const room = selected;
    closeSheet();
    // A folha é um Modal: esperar que desapareça antes de navegar (iOS).
    await waitForModalClose();
    if (room) router.push(`/room/${room.id}`);
  };

  const handleEdit = async () => {
    const room = selected;
    closeSheet();
    // A folha é um Modal: esperar que desapareça antes de navegar (iOS).
    await waitForModalClose();
    if (room) router.push({ pathname: '/publish', params: { roomId: room.id } });
  };

  const handleTogglePause = async () => {
    const room = selected;
    closeSheet();
    if (!room) return;
    // A folha é um Modal: esperar que desapareça antes do diálogo (iOS).
    await waitForModalClose();
    const next: Room['status'] = room.status === 'available' ? 'paused' : 'available';
    updateStatus.mutate(
      { roomId: room.id, status: next },
      {
        onSuccess: () => toast.success(next === 'paused' ? 'Quarto pausado' : 'Quarto reativado'),
        onError: (error) =>
          void dialog.fromError(error, { title: 'Não foi possível atualizar o quarto' }),
      },
    );
  };

  const handleMarkRented = async () => {
    const room = selected;
    closeSheet();
    if (!room) return;
    // A folha é um Modal: esperar que desapareça antes do diálogo (iOS).
    await waitForModalClose();
    const r = await dialog.confirm({
      icon: KeyRound,
      title: 'Marcar como arrendado?',
      message: 'O quarto deixará de aparecer nas pesquisas.',
      confirmLabel: 'Marcar como arrendado',
    });
    if (!r.ok) return;
    const markRented = () =>
      updateStatus.mutate(
        { roomId: room.id, status: 'rented' },
        {
          onSuccess: () => toast.success('Quarto marcado como arrendado'),
          onError: (error) =>
            void dialog.fromError(error, {
              title: 'Não foi possível atualizar o quarto',
              onRetry: markRented,
            }),
        },
      );
    markRented();
  };

  const handleDelete = async () => {
    const room = selected;
    closeSheet();
    if (!room) return;
    // A folha é um Modal: esperar que desapareça antes do diálogo (iOS).
    await waitForModalClose();
    const r = await dialog.confirm({
      icon: Trash2,
      title: 'Apagar quarto?',
      message: 'Esta ação é permanente e não pode ser revertida.',
      confirmLabel: 'Apagar',
      destructive: true,
    });
    if (!r.ok) return;
    const remove = () =>
      deleteRoom.mutate(room.id, {
        onSuccess: () => toast.success('Quarto apagado'),
        onError: (error) =>
          void dialog.fromError(error, {
            title: 'Não foi possível apagar o quarto',
            onRetry: remove,
          }),
      });
    remove();
  };

  const header = (
    <VStack className="gap-2 px-6" style={{ paddingTop: insets.top + 12 }}>
      <HStack className="items-center justify-between">
        <Text size="2xl" bold className="text-typography-900">
          Os meus quartos
        </Text>
        <Button onPress={() => router.push('/publish')} className="h-11 rounded-2xl px-4">
          <ButtonText>Publicar quarto</ButtonText>
        </Button>
      </HStack>
    </VStack>
  );

  const filterHeader = (
    <HStack className="items-center justify-end gap-3 px-6 pt-2">
      <Text size="sm" className="text-typography-500">
        {STATUS_OPTIONS.find((o) => o.key === filter)?.label}
      </Text>
      <Box className="relative">
        <Pressable
          onPress={() => setFilterOpen((v) => !v)}
          className="bg-primary-500 items-center justify-center rounded-2xl p-4"
        >
          <Icon as={ListFilter} size={20} className="text-typography-0" />
        </Pressable>
        {filterOpen && (
          <Box
            style={SHADOW.soft2}
            className="border-outline-100 bg-background-0 absolute top-full right-0 z-30 mt-1 w-44 rounded-lg border"
          >
            {STATUS_OPTIONS.map((o) => (
              <Pressable
                key={o.key}
                onPress={() => {
                  setFilter(o.key);
                  setFilterOpen(false);
                }}
                className="px-4 py-3"
              >
                <Text
                  className={cn(
                    'text-typography-700',
                    filter === o.key && 'font-body-bold text-primary-600',
                  )}
                >
                  {o.label}
                </Text>
              </Pressable>
            ))}
          </Box>
        )}
      </Box>
    </HStack>
  );

  return (
    <Box className="bg-background-0 flex-1">
      {header}

      {isPending ? (
        <VStack className="gap-6 px-6 pt-6">
          {[0, 1, 2].map((i) => (
            <RoomCardSkeleton key={i} fullWidth />
          ))}
        </VStack>
      ) : isError ? (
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
          <Text bold size="lg" className="text-typography-900 text-center">
            Ainda não publicou quartos
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            Publique o seu primeiro quarto para começar a receber pedidos.
          </Text>
          <Button onPress={() => router.push('/publish')} className="mt-2 h-12 rounded-2xl px-6">
            <ButtonText>Publicar o primeiro quarto</ButtonText>
          </Button>
        </VStack>
      ) : (
        <FlashList
          data={filtered}
          renderItem={({ item, index }) => (
            <Box className="px-6 pb-6">
              <FadeInView index={Math.min(index, 5)}>
                <RoomCard
                  room={item}
                  variant="owner"
                  onPress={() => router.push(`/room/${item.id}`)}
                  onMore={() => setSelected(item)}
                />
              </FadeInView>
            </Box>
          )}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={filterHeader}
          ListEmptyComponent={
            <VStack className="items-center gap-2 px-8 pt-12">
              <Text bold className="text-typography-900 text-center">
                Sem resultados
              </Text>
              <Text size="sm" className="text-typography-500 text-center">
                Não há quartos que correspondam ao filtro.
              </Text>
            </VStack>
          }
          contentContainerStyle={{
            paddingTop: 8,
            paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 16,
          }}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Actionsheet isOpen={!!selected} onClose={closeSheet} closeOnOverlayClick>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <VStack className="w-full px-2" style={{ paddingBottom: insets.bottom + 8 }}>
            <ActionRow icon={Eye} label="Ver anúncio" onPress={handleView} />
            <ActionRow icon={Pencil} label="Editar" onPress={handleEdit} />
            {selected?.status === 'available' && (
              <ActionRow icon={Pause} label="Pausar" onPress={handleTogglePause} />
            )}
            {selected?.status === 'paused' && (
              <ActionRow icon={Play} label="Reativar" onPress={handleTogglePause} />
            )}
            {selected?.status !== 'rented' && (
              <ActionRow
                icon={CircleCheck}
                label="Marcar como arrendado"
                onPress={handleMarkRented}
              />
            )}
            <ActionRow icon={Trash2} label="Apagar" onPress={handleDelete} destructive />
          </VStack>
        </ActionsheetContent>
      </Actionsheet>
    </Box>
  );
}
