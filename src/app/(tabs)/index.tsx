import { FlashList } from '@shopify/flash-list';
import { type Href, Redirect, useRouter } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RefetchIndicator } from '@/components/feedback/RefetchIndicator';
import { RecentRoomItemSkeleton, RoomCardSkeleton } from '@/components/feedback/skeletons';
import { TAB_BAR_HEIGHT } from '@/components/navigation/TabBar';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/FadeInView';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser } from '@/features/auth/hooks';
import { CategoryChips, type CategoryKey } from '@/features/rooms/components/CategoryChips';
import { HomeHeader } from '@/features/rooms/components/HomeHeader';
import { RecentRoomItem } from '@/features/rooms/components/RecentRoomItem';
import { RoomCard } from '@/features/rooms/components/RoomCard';
import { SearchBar } from '@/features/rooms/components/SearchBar';
import { type SectionKey, SectionTabs } from '@/features/rooms/components/SectionTabs';
import { featuredRooms, nearbyRooms, recommendedRooms } from '@/features/rooms/home';
import { useRoomSearch } from '@/features/rooms/hooks';
import type { Room } from '@/features/rooms/schemas';
import { useDeviceLocation } from '@/features/rooms/useDeviceLocation';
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
  const location = useDeviceLocation();

  const city = profile?.city;
  const isStudent = profile?.accountType === 'student';

  // Lista do carrossel conforme o separador ativo.
  const sectionList = useMemo(() => {
    if (section === 'nearby') return nearbyRooms(rooms, location.coords, city);
    if (section === 'recommended') return recommendedRooms(rooms, { city, isStudent });
    return featuredRooms(rooms);
  }, [section, rooms, location.coords, city, isStudent]);

  // "Recentes" filtrados pela categoria (tipo de quarto).
  const recentList = useMemo(
    () => (category === 'all' ? rooms : rooms.filter((r) => r.roomType === category)),
    [rooms, category],
  );

  const handleSection = (key: SectionKey) => {
    setSection(key);
    // A localização só é pedida quando o utilizador toca em "Perto de si".
    if (key === 'nearby' && location.status === 'idle') void location.request();
  };

  // O senhorio não tem "Início"; a primeira página é "Os meus quartos".
  if (user && profile?.accountType === 'landlord') {
    return <Redirect href={'/my-rooms' as Href} />;
  }

  const listData: (Room | null)[] = isPending ? [null, null, null] : recentList;
  const sectionLoading = isPending || (section === 'nearby' && location.status === 'loading');
  // "Perto de si" sem localização nem cidade no perfil: convite a permitir.
  const showAllowLocation =
    section === 'nearby' && !sectionLoading && !location.coords && sectionList.length === 0;

  const header = (
    <VStack className="gap-6 px-6 pt-6">
      <HomeHeader />
      <SearchBar />
      <SectionTabs active={section} onChange={handleSection} />
      {showAllowLocation ? (
        <VStack className="border-outline-100 items-center gap-3 rounded-2xl border px-6 py-8">
          <Box className="bg-primary-50 h-12 w-12 items-center justify-center rounded-full">
            <Icon as={MapPin} size="lg" className="text-primary-600" />
          </Box>
          <Text bold className="text-typography-900 text-center">
            Veja os quartos mais perto de si
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            Permita o acesso à localização ou indique a sua cidade no perfil.
          </Text>
          <Button onPress={location.allow} className="mt-1 h-12 rounded-2xl px-6">
            <ButtonText>Permitir localização</ButtonText>
          </Button>
        </VStack>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-4 pr-6"
        >
          {sectionLoading
            ? [0, 1, 2].map((i) => <RoomCardSkeleton key={i} />)
            : sectionList.map((room, index) => (
                <FadeInView key={room.id} index={index}>
                  <RoomCard room={room} onPress={() => router.push(`/room/${room.id}`)} />
                </FadeInView>
              ))}
        </ScrollView>
      )}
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
      renderItem={({ item, index }) => (
        <Box className="px-6 pb-6">
          {item ? (
            <FadeInView index={Math.min(index, 5)}>
              <RecentRoomItem room={item} onPress={() => router.push(`/room/${item.id}`)} />
            </FadeInView>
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
        ) : rooms.length > 0 ? (
          <VStack className="items-center gap-3 px-8 pt-8">
            <Text bold size="lg" className="text-typography-900 text-center">
              Sem quartos deste tipo
            </Text>
            <Text size="sm" className="text-typography-500 text-center">
              Experimente outro tipo de quarto.
            </Text>
            <Button onPress={() => setCategory('all')} className="mt-2 h-12 rounded-2xl px-6">
              <ButtonText>Ver todos</ButtonText>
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
