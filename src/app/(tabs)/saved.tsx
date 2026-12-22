import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { HeartOff } from 'lucide-react-native';
import { RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { RoomCardSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { TAB_BAR_HEIGHT } from '@/components/navigation/TabBar';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/FadeInView';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useFavoriteRooms, useToggleFavorite } from '@/features/favorites/hooks';
import type { SavedRoom } from '@/features/favorites/schemas';
import { RoomCard } from '@/features/rooms/components/RoomCard';

function UnavailableCard({ roomId, onRemove }: { roomId: string; onRemove: (id: string) => void }) {
  return (
    <Box className="border-outline-100 bg-background-50 w-full items-center gap-3 rounded-2xl border px-6 py-10">
      <Box className="bg-background-100 h-14 w-14 items-center justify-center rounded-full">
        <Icon as={HeartOff} size="lg" className="text-typography-400" />
      </Box>
      <Text bold className="text-typography-700 text-center">
        Indisponível
      </Text>
      <Text size="sm" className="text-typography-500 text-center">
        Este quarto já não está disponível. Pode removê-lo dos guardados.
      </Text>
      <Pressable
        onPress={() => onRemove(roomId)}
        accessibilityRole="button"
        className="border-outline-200 bg-background-0 mt-1 rounded-xl border px-5 py-2"
      >
        <Text className="text-error-600 font-body-medium">Remover</Text>
      </Pressable>
    </Box>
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
      <Box className="px-6 pb-6">
        {room != null && item.available ? (
          <FadeInView index={Math.min(index, 5)}>
            <RoomCard room={room} onPress={() => router.push(`/room/${room.id}`)} fullWidth />
          </FadeInView>
        ) : (
          <UnavailableCard roomId={item.roomId} onRemove={remove} />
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
        className="text-typography-900 px-6 pb-4"
        style={{ paddingTop: insets.top + 12 }}
      >
        Guardados
      </Text>
      <FlashList
        data={items}
        renderItem={renderItem}
        keyExtractor={(item) => item.roomId}
        ListEmptyComponent={
          isPending ? (
            <VStack className="gap-6 px-6">
              {[0, 1, 2].map((i) => (
                <RoomCardSkeleton key={i} fullWidth />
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
