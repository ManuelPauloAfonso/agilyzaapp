import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import {
  CircleCheck,
  Eye,
  HeartHandshake,
  KeyRound,
  ListFilter,
  Pause,
  Pencil,
  Play,
  Trash2,
} from 'lucide-react-native';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { LoadFailedNotice } from '@/components/feedback/LoadFailedNotice';
import { RoomCardSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { DropdownMenu, type MenuAnchor } from '@/components/menu/DropdownMenu';
import { TAB_BAR_HEIGHT } from '@/components/navigation/TabBar';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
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
import type { Room } from '@/features/rooms/schemas';
import { t } from '@/i18n';
import { waitForModalClose } from '@/lib/modal';

type StatusFilter = 'all' | 'available' | 'paused' | 'rented';

const STATUS_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: t('Todos') },
  { key: 'available', label: t('Disponíveis') },
  { key: 'paused', label: t('Pausados') },
  { key: 'rented', label: t('Arrendados') },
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
  const roomsQuery = useMyRooms();
  const { data: rooms } = roomsQuery;
  const updateStatus = useUpdateRoomStatus();
  const deleteRoom = useDeleteRoom();

  const [filter, setFilter] = useState<StatusFilter>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const filterAnchor = useRef<MenuAnchor>(null);
  const [selected, setSelected] = useState<Room | null>(null);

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
        onSuccess: () =>
          toast.success(next === 'paused' ? t('Quarto pausado') : t('Quarto reativado')),
        onError: (error) =>
          void dialog.fromError(error, { title: t('Não foi possível atualizar o quarto') }),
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
      title: t('Marcar como arrendado?'),
      message: t('O quarto deixará de aparecer nas pesquisas.'),
      confirmLabel: t('Marcar como arrendado'),
    });
    if (!r.ok) return;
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

  const handleDelete = async () => {
    const room = selected;
    closeSheet();
    if (!room) return;
    // A folha é um Modal: esperar que desapareça antes do diálogo (iOS).
    await waitForModalClose();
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
                  onMore={() => setSelected(item)}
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

      <Actionsheet isOpen={!!selected} onClose={closeSheet} closeOnOverlayClick>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <VStack className="w-full px-2" style={{ paddingBottom: insets.bottom + 8 }}>
            <ActionRow icon={Eye} label={t('Ver anúncio')} onPress={handleView} />
            <ActionRow icon={Pencil} label={t('Editar')} onPress={handleEdit} />
            {selected?.status === 'available' && (
              <ActionRow icon={Pause} label={t('Pausar')} onPress={handleTogglePause} />
            )}
            {selected?.status === 'paused' && (
              <ActionRow icon={Play} label={t('Reativar')} onPress={handleTogglePause} />
            )}
            {selected?.status !== 'rented' && (
              <ActionRow
                icon={CircleCheck}
                label={t('Marcar como arrendado')}
                onPress={handleMarkRented}
              />
            )}
            <ActionRow icon={Trash2} label={t('Apagar')} onPress={handleDelete} destructive />
          </VStack>
        </ActionsheetContent>
      </Actionsheet>
    </Box>
  );
}
