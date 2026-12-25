import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import {
  CircleCheck,
  Eye,
  HeartHandshake,
  ListFilter,
  Pause,
  Pencil,
  Play,
  Trash2,
  Users,
} from 'lucide-react-native';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { LoadFailedNotice } from '@/components/feedback/LoadFailedNotice';
import { RoomCardSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { DropdownMenu, type MenuAnchor, type MenuOption } from '@/components/menu/DropdownMenu';
import { TAB_BAR_HEIGHT } from '@/components/navigation/TabBar';
import { Box } from '@/components/ui/box';
import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/FadeInView';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useMyMatches } from '@/features/match/hooks';
import { RoomCard } from '@/features/rooms/components/RoomCard';
import { useDeleteRoom, useMyRooms, useUpdateRoomStatus } from '@/features/rooms/hooks';
import { canHaveResidents, type Room } from '@/features/rooms/schemas';
import { t } from '@/i18n';

type StatusFilter = 'all' | 'available' | 'paused' | 'rented';

const STATUS_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: t('Todos') },
  { key: 'available', label: t('Disponíveis') },
  { key: 'paused', label: t('Pausados') },
  { key: 'rented', label: t('Arrendados') },
];

type MenuKey = 'view' | 'edit' | 'residents' | 'pause' | 'rented' | 'delete';

const menuOptions = (room: Room | null): MenuOption<MenuKey>[] => [
  { key: 'view', label: t('Ver anúncio'), icon: Eye },
  { key: 'edit', label: t('Editar'), icon: Pencil },
  // Com 1 quarto não há colegas de casa; se ficou alguém, tem de se poder remover.
  ...(room && (canHaveResidents(room) || room.residents.length + room.linkedResidents.length > 0)
    ? [{ key: 'residents' as const, label: t('Quem vive na casa'), icon: Users }]
    : []),
  ...(room?.status === 'available'
    ? [{ key: 'pause' as const, label: t('Pausar'), icon: Pause }]
    : room?.status === 'paused'
      ? [{ key: 'pause' as const, label: t('Reativar'), icon: Play }]
      : []),
  ...(room?.status !== 'rented'
    ? [{ key: 'rented' as const, label: t('Marcar como arrendado'), icon: CircleCheck }]
    : []),
  { key: 'delete', label: t('Apagar'), icon: Trash2, destructive: true },
];

export default function MyRoomsScreen() {
  const router = useRouter();
  const toast = useFeedbackToast();
  const insets = useSafeAreaInsets();
  const roomsQuery = useMyRooms();
  const { data: rooms } = roomsQuery;
  const updateStatus = useUpdateRoomStatus();
  const deleteRoom = useDeleteRoom();

  const [filter, setFilter] = useState<StatusFilter>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const filterAnchor = useRef<MenuAnchor>(null);
  const [selected, setSelected] = useState<Room | null>(null);
  const menuAnchor = useRef<MenuAnchor | null>(null);

  const { data: matches } = useMyMatches();
  /** Destaca quem mostrou interesse e está à espera de resposta. */
  const studentsLabel = (roomId: string) => {
    const waiting = (matches ?? []).filter(
      (m) => m.roomId === roomId && m.status === 'interested',
    ).length;
    if (waiting === 0) return t('Estudantes interessados');
    return waiting === 1
      ? t('1 estudante interessado')
      : t('{{waiting}} estudantes interessados', { waiting });
  };

  const list = rooms ?? [];
  const filtered = list.filter((r) => filter === 'all' || r.status === filter);

  const handleView = (room: Room) => {
    router.push(`/room/${room.id}`);
  };

  const handleEdit = (room: Room) => {
    router.push({ pathname: '/publish', params: { roomId: room.id } });
  };

  const handleTogglePause = (room: Room) => {
    const next: Room['status'] = room.status === 'available' ? 'paused' : 'available';
    updateStatus.mutate(
      { roomId: room.id, status: next },
      {
        onSuccess: () =>
          toast.success(next === 'paused' ? t('Quarto pausado') : t('Quarto reativado')),
        onError: (error) =>
          void dialog.fromError(error, { title: t('Não foi possível atualizar o quarto') }),
      },
    );
  };

  const handleMarkRented = (room: Room) => {
    const markRented = () =>
      updateStatus.mutate(
        { roomId: room.id, status: 'rented' },
        {
          onSuccess: () => toast.success(t('Quarto marcado como arrendado')),
          onError: (error) =>
            void dialog.fromError(error, {
              title: t('Não foi possível atualizar o quarto'),
              onRetry: markRented,
            }),
        },
      );
    markRented();
  };

  const handleDelete = async (room: Room) => {
    const r = await dialog.confirm({
      icon: Trash2,
      title: t('Apagar quarto?'),
      message: t('Esta ação é permanente e não pode ser revertida.'),
      confirmLabel: t('Apagar'),
      destructive: true,
    });
    if (!r.ok) return;
    const remove = () =>
      deleteRoom.mutate(room.id, {
        onSuccess: () => toast.success(t('Quarto apagado')),
        onError: (error) =>
          void dialog.fromError(error, {
            title: t('Não foi possível apagar o quarto'),
            onRetry: remove,
          }),
      });
    remove();
  };

  const MENU_ACTIONS: Record<MenuKey, (room: Room) => void> = {
    view: handleView,
    edit: handleEdit,
    residents: (room) => router.push(`/residents/${room.id}`),
    pause: handleTogglePause,
    rented: handleMarkRented,
    delete: (room) => void handleDelete(room),
  };

  const header = (
    <VStack className="gap-2 px-6" style={{ paddingTop: insets.top + 12 }}>
      <HStack className="items-center justify-between">
        <Text size="2xl" bold className="text-typography-900">
          {t('Os meus quartos')}
        </Text>
        <Button onPress={() => router.push('/publish')} className="h-11 rounded-2xl px-4">
          <ButtonText>{t('Publicar quarto')}</ButtonText>
        </Button>
      </HStack>
    </VStack>
  );

  const filterHeader = (
    <HStack className="items-center justify-end gap-3 px-6 pt-2">
      <Text size="sm" className="text-typography-500">
        {STATUS_OPTIONS.find((o) => o.key === filter)?.label}
      </Text>
      <View ref={filterAnchor} collapsable={false}>
        <Pressable
          onPress={() => setFilterOpen((v) => !v)}
          accessibilityLabel={t('Filtrar por estado')}
          className="bg-primary-500 items-center justify-center rounded-2xl p-4"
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
      {header}

      {!rooms ? (
        <VStack className="gap-6 px-6 pt-6">
          <LoadFailedNotice queries={[roomsQuery]} className="" />
          {[0, 1, 2].map((i) => (
            <RoomCardSkeleton key={i} fullWidth />
          ))}
        </VStack>
      ) : list.length === 0 ? (
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Text bold size="lg" className="text-typography-900 text-center">
            {t('Ainda não publicou quartos')}
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            {t('Publique o seu primeiro quarto para começar a receber propostas de estudantes.')}
          </Text>
          <Button onPress={() => router.push('/publish')} className="mt-2 h-12 rounded-2xl px-6">
            <ButtonText>{t('Publicar o primeiro quarto')}</ButtonText>
          </Button>
        </VStack>
      ) : (
        <FlashList
          data={filtered}
          extraData={matches}
          renderItem={({ item, index }) => (
            <Box className="gap-4 px-6 pb-6">
              <FadeInView index={Math.min(index, 5)}>
                <RoomCard
                  room={item}
                  variant="owner"
                  onPress={() => router.push(`/room/${item.id}`)}
                  onMore={(anchor) => {
                    menuAnchor.current = anchor.current;
                    setSelected(item);
                  }}
                />
              </FadeInView>
              {item.status === 'available' ? (
                <Button
                  variant="outline"
                  onPress={() => router.push(`/match/${item.id}`)}
                  className="h-12 rounded-2xl"
                >
                  <ButtonIcon as={HeartHandshake} />
                  <ButtonText>{studentsLabel(item.id)}</ButtonText>
                </Button>
              ) : null}
            </Box>
          )}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={filterHeader}
          ListEmptyComponent={
            <VStack className="items-center gap-2 px-8 pt-12">
              <Text bold className="text-typography-900 text-center">
                {t('Sem resultados')}
              </Text>
              <Text size="sm" className="text-typography-500 text-center">
                {t('Não há quartos que correspondam ao filtro.')}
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

      <DropdownMenu
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        anchorRef={menuAnchor}
        options={menuOptions(selected)}
        onSelect={(key) => {
          if (selected) MENU_ACTIONS[key](selected);
        }}
      />
    </Box>
  );
}
