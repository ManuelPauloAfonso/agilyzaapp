import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { HeartOff } from 'lucide-react-native';
import { RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { CompactRoomItemSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { TAB_BAR_HEIGHT } from '@/components/navigation/TabBar';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/FadeInView';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useFavoriteRooms, useToggleFavorite } from '@/features/favorites/hooks';
import type { SavedRoom } from '@/features/favorites/schemas';
import { RecentRoomItem } from '@/features/rooms/components/RecentRoomItem';

function UnavailableRow({ roomId, onRemove }: { roomId: string; onRemove: (id: string) => void }) {
  return (
    <HStack className="items-center gap-4">
      <Box className="bg-background-100 h-24 w-24 items-center justify-center rounded-2xl">
        <Icon as={HeartOff} size="lg" className="text-typography-400" />
      </Box>
      <VStack className="flex-1 gap-1">
        <Text bold className="text-typography-700">
          Indisponível
        </Text>
        <Text size="sm" className="text-typography-500">
          Este quarto já não está disponível.
        </Text>
      </VStack>
      <Pressable
        onPress={() => onRemove(roomId)}
        accessibilityRole="button"
        className="self-start p-1"
      >
        <Text size="sm" className="text-error-600 font-body-medium">
          Remover
        </Text>
      </Pressable>
    </HStack>
  );
}

export default function SavedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useFeedbackToast();
  const { data, isPending, isError, isRefetching, refetch } = useFavoriteRooms();
  const toggleFavorite = useToggleFavorite();
  const items = data ?? [];

  const remove = (roomId: string) => {
    toggleFavorite.mutate(
      { roomId, add: false },
      {
        onSuccess: () => {
          toast.success('Removido dos guardados');
        },
        onError: (error) =>
          void dialog.fromError(error, {
            title: 'Não foi possível remover',
            onRetry: () => remove(roomId),
          }),
      },
    );
  };

  const renderItem = ({ item, index }: { item: SavedRoom; index: number }) => {
    const room = item.room;
    return (
      <Box className="px-6 py-3">
        {room != null && item.available ? (
          <FadeInView index={Math.min(index, 5)}>
            <RecentRoomItem
              room={room}
              saved
              compact
              onPress={(id) => router.push(`/room/${id}`)}
              onToggleSave={(id) => remove(id)}
            />
          </FadeInView>
        ) : (
          <UnavailableRow roomId={item.roomId} onRemove={remove} />
        )}
      </Box>
    );
  };

  return (
    <Box className="bg-background-0 flex-1">
      {/* Título fixo, como nos outros separadores: só a lista se mexe. */}
      <Text
        size="2xl"
        bold
        className="text-typography-900 px-6 pb-2"
        style={{ paddingTop: insets.top + 12 }}
      >
        Guardados
      </Text>
      <FlashList
        data={items}
        renderItem={renderItem}
        keyExtractor={(item) => item.roomId}
        ItemSeparatorComponent={() => <Box className="bg-background-100 mx-6 h-px" />}
        ListEmptyComponent={
          isPending ? (
            <VStack className="gap-6 px-6 pt-3">
              {[0, 1, 2, 3, 4].map((i) => (
                <CompactRoomItemSkeleton key={i} />
              ))}
            </VStack>
          ) : isError ? (
            <VStack className="items-center justify-center gap-3 px-8 pt-16">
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
          ) : (
            <VStack className="items-center justify-center gap-3 px-8 pt-16">
              <Box className="bg-primary-50 h-16 w-16 items-center justify-center rounded-full">
                <Icon as={HeartOff} size="xl" className="text-primary-600" />
              </Box>
              <Text bold size="lg" className="text-typography-900 text-center">
                Ainda não guardaste quartos
              </Text>
              <Text size="sm" className="text-typography-500 text-center">
                Toca no coração de um quarto para o guardares aqui.
              </Text>
              <Button onPress={() => router.push('/')} className="mt-2 h-12 rounded-2xl px-6">
                <ButtonText>Explorar quartos</ButtonText>
              </Button>
            </VStack>
          )
        }
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
        contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 16 }}
        showsVerticalScrollIndicator={false}
      />
    </Box>
  );
}
