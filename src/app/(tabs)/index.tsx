import { FlashList } from '@shopify/flash-list';
import { type Href, Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RefetchIndicator } from '@/components/feedback/RefetchIndicator';
import { RecentRoomItemSkeleton, RoomCardSkeleton } from '@/components/feedback/skeletons';
import { TAB_BAR_HEIGHT } from '@/components/navigation/TabBar';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser } from '@/features/auth/hooks';
import { CategoryChips, type CategoryKey } from '@/features/rooms/components/CategoryChips';
import { HomeHeader } from '@/features/rooms/components/HomeHeader';
import { RecentRoomItem } from '@/features/rooms/components/RecentRoomItem';
import { RoomCard } from '@/features/rooms/components/RoomCard';
import { SearchBar } from '@/features/rooms/components/SearchBar';
import { type SectionKey, SectionTabs } from '@/features/rooms/components/SectionTabs';
import { useRoomSearch } from '@/features/rooms/hooks';
import type { Room } from '@/features/rooms/schemas';
import { useMyProfile } from '@/features/users/hooks';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    data,
    isPending,
    isError,
    isRefetching,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useRoomSearch();
  const rooms = data?.pages.flatMap((page) => page.rooms) ?? [];

  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();

  const [section, setSection] = useState<SectionKey>('featured');
  const [category, setCategory] = useState<CategoryKey>('all');

  // O senhorio não tem "Início"; a primeira página é "Os meus quartos".
  if (user && profile?.accountType === 'landlord') {
    return <Redirect href={'/my-rooms' as Href} />;
  }

  const roomsList = rooms;
  const listData: (Room | null)[] = isPending ? [null, null, null] : roomsList;

  const header = (
    <VStack className="gap-6 px-6 pt-6">
      <HomeHeader />
      <SearchBar />
      <SectionTabs active={section} onChange={setSection} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-4 pr-6"
      >
        {isPending
          ? [0, 1, 2].map((i) => <RoomCardSkeleton key={i} />)
          : roomsList.map((room) => (
              <RoomCard key={room.id} room={room} onPress={() => router.push(`/room/${room.id}`)} />
            ))}
      </ScrollView>
      <CategoryChips active={category} onChange={setCategory} />
      <HStack className="items-center gap-2">
        <Text size="2xl" bold className="text-typography-900">
          Recentes
        </Text>
        <RefetchIndicator visible={isRefetching && rooms.length > 0} />
      </HStack>
    </VStack>
  );

  return (
    <FlashList
      data={listData}
      renderItem={({ item }) => (
        <Box className="px-6 pb-6">
          {item ? (
            <RecentRoomItem room={item} onPress={() => router.push(`/room/${item.id}`)} />
          ) : (
            <RecentRoomItemSkeleton />
          )}
        </Box>
      )}
      keyExtractor={(item, index) => item?.id ?? `skeleton-${index}`}
      ListHeaderComponent={header}
      ListEmptyComponent={
        isError ? (
          <VStack className="items-center gap-3 px-8 pt-8">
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
          <VStack className="items-center gap-3 px-8 pt-8">
            <Text bold size="lg" className="text-typography-900 text-center">
              Ainda não há quartos disponíveis
            </Text>
            <Text size="sm" className="text-typography-500 text-center">
              Volte mais tarde: novos quartos são publicados todos os dias.
            </Text>
          </VStack>
        )
      }
      onEndReached={() => {
        if (hasNextPage && !isFetchingNextPage) fetchNextPage();
      }}
      onEndReachedThreshold={0.5}
      contentContainerStyle={{
        paddingTop: insets.top,
        paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 16,
      }}
      showsVerticalScrollIndicator={false}
    />
  );
}
