import { FlashList } from '@shopify/flash-list';
import { type Href, Redirect, useRouter } from 'expo-router';
import { HeartHandshake, MapPin } from 'lucide-react-native';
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
import { SectionCard } from '@/features/bookings/components/InfoCard';
import { useFavoriteIds, useToggleSave } from '@/features/favorites/hooks';
import { useCompatibleRooms, usePreferences, useRoomScore } from '@/features/match/hooks';
import { MIN_MATCH_SCORE } from '@/features/match/score';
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

/** Máximo de cartões no carrossel de cima (não é virtualizado). */
const CAROUSEL_LIMIT = 10;
/** Só os primeiros itens entram com animação; os montados no scroll aparecem já. */
const ANIMATED_ITEMS = 6;

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const isLandlord = !!user && profile?.accountType === 'landlord';

  const {
    data,
    isPending,
    isError,
    isRefetching,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = useRoomSearch({}, { enabled: !isLandlord });
  const rooms = data?.pages.flatMap((page) => page.rooms) ?? [];

  // Guardados lidos uma vez para a lista toda (em vez de uma query por cartão).
  const { data: favoriteIds } = useFavoriteIds();
  const toggleSave = useToggleSave();
  const openRoom = (roomId: string) => router.push(`/room/${roomId}`);

  const [section, setSection] = useState<SectionKey>('featured');
  const [category, setCategory] = useState<CategoryKey>('all');
  const location = useDeviceLocation();

  const city = profile?.city;
  const isStudent = profile?.accountType === 'student';

  // Com "O que procuro" preenchido, "Recomendados" são os mais compatíveis.
  const { data: prefs, isSuccess: prefsReady } = usePreferences();
  const compatible = useCompatibleRooms({ enabled: section === 'recommended' });
  const scoreOf = useRoomScore();
  /** Só se mostra a percentagem dos quartos compatíveis. */
  const matchOf = (room: Room) => {
    const score = scoreOf(room)?.score;
    return score != null && score >= MIN_MATCH_SCORE ? score : undefined;
  };

  // Lista do carrossel conforme o separador ativo.
  const sectionList = useMemo(() => {
    const list =
      section === 'nearby'
        ? nearbyRooms(rooms, location.coords, city)
        : section === 'recommended'
          ? compatible.matches.length > 0
            ? compatible.matches.map((m) => m.room)
            : recommendedRooms(rooms, { city, isStudent })
          : featuredRooms(rooms);
    return list.slice(0, CAROUSEL_LIMIT);
  }, [section, rooms, location.coords, city, isStudent, compatible.matches]);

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
  if (isLandlord) {
    return <Redirect href={'/my-rooms' as Href} />;
  }

  const listData: (Room | null)[] = isPending ? [null, null, null] : recentList;
  const sectionLoading =
    isPending ||
    (section === 'nearby' && location.status === 'loading') ||
    (section === 'recommended' && !!prefs && compatible.isPending);
  // "Perto de si" sem localização nem cidade no perfil: convite a permitir.
  const showAllowLocation =
    section === 'nearby' && !sectionLoading && !location.coords && sectionList.length === 0;

  const header = (
    <VStack className="gap-6 px-6 pt-4">
      <SearchBar />
      <SectionTabs active={section} onChange={handleSection} />
      {section === 'recommended' && isStudent && prefsReady ? (
        <SectionCard>
          <HStack className="items-center gap-3">
            <Box className="bg-primary-50 h-12 w-12 items-center justify-center rounded-full">
              <Icon as={HeartHandshake} size="lg" className="text-primary-600" />
            </Box>
            <VStack className="flex-1 gap-0.5">
              <Text bold className="text-typography-900">
                {prefs ? 'Os seus matches' : 'Encontre o seu match'}
              </Text>
              <Text size="sm" className="text-typography-500">
                {prefs
                  ? 'Quartos compatíveis, convites e matches.'
                  : 'Diga o que procura e veja quanto cada quarto combina consigo.'}
              </Text>
            </VStack>
          </HStack>
          <Button
            variant={prefs ? 'outline' : 'solid'}
            onPress={() => router.push(prefs ? '/match' : '/preferences')}
            className="h-12 rounded-2xl"
          >
            <ButtonText>{prefs ? 'Ver todos' : 'Dizer o que procuro'}</ButtonText>
          </Button>
        </SectionCard>
      ) : null}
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
                  <RoomCard
                    room={room}
                    match={matchOf(room)}
                    onPress={() => openRoom(room.id)}
                    saved={favoriteIds?.has(room.id) ?? false}
                    onToggleSave={toggleSave}
                  />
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
    // Topo fixo (área do relógio + saudação), como no iOS: só a lista se mexe.
    <Box className="bg-background-0 flex-1" style={{ paddingTop: insets.top }}>
      <Box className="px-6 pt-4 pb-2">
        <HomeHeader />
      </Box>
      <FlashList
        data={listData}
        renderItem={({ item, index }) => (
          <Box className="px-6 pb-6">
            {item ? (
              <FadeInView index={index} animate={index < ANIMATED_ITEMS}>
                <RecentRoomItem
                  room={item}
                  match={matchOf(item)}
                  saved={favoriteIds?.has(item.id) ?? false}
                  onPress={openRoom}
                  onToggleSave={toggleSave}
                />
              </FadeInView>
            ) : (
              <RecentRoomItemSkeleton />
            )}
          </Box>
        )}
        // As percentagens mudam quando muda o que o estudante procura.
        extraData={prefs}
        keyExtractor={(item, index) => item?.id ?? `skeleton-${index}`}
        // Esqueletos e cartões em grupos de reciclagem separados.
        getItemType={(item) => (item ? 'room' : 'skeleton')}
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
        ListFooterComponent={
          isFetchNextPageError ? (
            <VStack className="items-center gap-3 px-8 pb-6">
              <Text size="sm" className="text-typography-500 text-center">
                Não foi possível carregar mais quartos.
              </Text>
              <Button onPress={() => fetchNextPage()} className="h-12 rounded-2xl px-6">
                <ButtonText>Tentar de novo</ButtonText>
              </Button>
            </VStack>
          ) : isFetchingNextPage ? (
            <Box className="items-center pb-6">
              <RefetchIndicator visible />
            </Box>
          ) : null
        }
        onEndReached={() => {
          // Depois de um erro, só volta a tentar com "Tentar de novo".
          if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 16 }}
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />
    </Box>
  );
}
