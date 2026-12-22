import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Map as MapIcon, Search, SlidersHorizontal, X } from 'lucide-react-native';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RefetchIndicator } from '@/components/feedback/RefetchIndicator';
import { RoomCardSkeleton } from '@/components/feedback/skeletons';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/FadeInView';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Input, InputField, InputIcon, InputSlot } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { RoomCard } from '@/features/rooms/components/RoomCard';
import { useRoomSearch } from '@/features/rooms/hooks';
import type { Room } from '@/features/rooms/schemas';
import { QuickCityChips } from '@/features/rooms/search/components/QuickCityChips';
import { RecentSearches } from '@/features/rooms/search/components/RecentSearches';
import { SearchFiltersSheet } from '@/features/rooms/search/components/SearchFiltersSheet';
import { useDebouncedValue } from '@/features/rooms/search/hooks';
import {
  filtersToParams,
  parseQueryParam,
  parseSearchFilters,
  type SearchRouteParams,
} from '@/features/rooms/search/params';
import {
  countActiveFilters,
  filterRooms,
  type SearchFilters,
} from '@/features/rooms/search/schemas';
import { useRecentSearches } from '@/features/rooms/search/store';
import { MODAL_DISMISS_MS } from '@/lib/modal';

function SearchErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <VStack className="flex-1 items-center justify-center gap-3 px-8">
      <Text bold size="lg" className="text-typography-900 text-center">
        Não foi possível carregar
      </Text>
      <Text size="sm" className="text-typography-500 text-center">
        Verifique a sua ligação e tente de novo.
      </Text>
      <Button onPress={onRetry} className="mt-2 h-12 rounded-2xl px-6">
        <ButtonText>Tentar de novo</ButtonText>
      </Button>
    </VStack>
  );
}

function SearchEmptyState({ onClear }: { onClear: () => void }) {
  return (
    <VStack className="items-center gap-3 px-8 pt-16">
      <Text bold size="lg" className="text-typography-900 text-center">
        Nenhum quarto encontrado
      </Text>
      <Text size="sm" className="text-typography-500 text-center">
        Tente outra pesquisa ou limpe os filtros.
      </Text>
      <Button onPress={onClear} className="mt-2 h-12 rounded-2xl px-6">
        <ButtonText>Limpar filtros</ButtonText>
      </Button>
    </VStack>
  );
}

export default function SearchScreen() {
  const params = useLocalSearchParams<SearchRouteParams>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const inputRef = useRef<ComponentRef<typeof InputField>>(null);

  const appliedFilters = parseSearchFilters(params);
  const paramQuery = parseQueryParam(params.q);

  const [query, setQuery] = useState(paramQuery);
  const debouncedQuery = useDebouncedValue(query, 300);
  // `?filters=1` vem do botão de filtros da Home: abre já o painel. Fica
  // guardado no primeiro render porque o parâmetro é limpo logo a seguir.
  const [openedWithFilters] = useState(() => parseQueryParam(params.filters) === '1');
  const wantsFilters = parseQueryParam(params.filters) === '1';
  // A folha é um Modal: abri-la durante a animação de entrada do ecrã falha no
  // iOS, por isso só abre depois de o ecrã aparecer (efeito abaixo).
  const [filtersOpen, setFiltersOpen] = useState(false);

  const searches = useRecentSearches((state) => state.searches);
  const addSearch = useRecentSearches((state) => state.addSearch);
  const clearSearches = useRecentSearches((state) => state.clearSearches);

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
  } = useRoomSearch(appliedFilters);

  const rooms = data?.pages.flatMap((page) => page.rooms) ?? [];
  const visibleRooms = filterRooms(rooms, appliedFilters, debouncedQuery);
  const activeFilterCount = countActiveFilters(appliedFilters);

  // O teclado abre ao entrar em /search (a barra da Home navega para aqui),
  // excepto quando a entrada é pelo botão de filtros.
  useEffect(() => {
    if (openedWithFilters) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 300);
    return () => clearTimeout(timer);
  }, [openedWithFilters]);

  // `?filters=1` é só um gatilho: depois de abrir o painel, sai dos parâmetros.
  useEffect(() => {
    if (!wantsFilters) return;
    router.setParams({ filters: undefined });
  }, [wantsFilters, router]);

  useEffect(() => {
    if (!openedWithFilters) return;
    const timer = setTimeout(() => setFiltersOpen(true), MODAL_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [openedWithFilters]);

  // Mantém a query de texto nos parâmetros da rota (debounce de 300 ms).
  useEffect(() => {
    const next = debouncedQuery.trim();
    if (next === paramQuery) return;
    router.setParams({ q: next || undefined });
  }, [debouncedQuery, paramQuery, router]);

  // Como os filtros são aplicados no cliente, continua a paginar enquanto a
  // página atual não tiver resultados (ex.: pesquisa só existe na página 2).
  const shouldAutoFetch =
    !isPending &&
    !isError &&
    !isFetchNextPageError &&
    visibleRooms.length === 0 &&
    !!hasNextPage &&
    !isFetchingNextPage;

  useEffect(() => {
    if (shouldAutoFetch) fetchNextPage();
  }, [shouldAutoFetch, fetchNextPage]);

  const showSkeletons =
    isPending || (visibleRooms.length === 0 && !!hasNextPage && !isFetchNextPageError);
  const listData: (Room | null)[] = showSkeletons ? [null, null, null] : visibleRooms;

  const countText =
    visibleRooms.length === 1 && !hasNextPage
      ? '1 quarto'
      : `${visibleRooms.length}${hasNextPage ? '+' : ''} quartos`;

  const submitQuery = (value = query) => {
    const trimmed = value.trim();
    setQuery(trimmed);
    if (trimmed) addSearch(trimmed);
    router.setParams({ q: trimmed || undefined });
  };

  const openRoom = (room: Room) => {
    const trimmed = query.trim();
    if (trimmed) addSearch(trimmed);
    router.push(`/room/${room.id}`);
  };

  const applyFilters = (next: SearchFilters) => {
    router.setParams(filtersToParams(next));
  };

  const clearAll = () => {
    setQuery('');
    router.setParams({ ...filtersToParams({}), q: undefined });
  };

  const header = (
    <VStack className="gap-5 pb-4">
      {query.trim() === '' ? (
        <Box className="px-6">
          <RecentSearches searches={searches} onSelect={submitQuery} onClear={clearSearches} />
        </Box>
      ) : null}
      {!showSkeletons && !isError ? (
        <HStack className="items-center gap-2 px-6">
          <Text size="sm" className="text-typography-500">
            {countText}
          </Text>
          <RefetchIndicator visible={isRefetching} />
        </HStack>
      ) : null}
    </VStack>
  );

  const footer = (
    <VStack className="items-center gap-2 py-4">
      {isFetchingNextPage && visibleRooms.length > 0 ? <Spinner size="small" /> : null}
      {isFetchNextPageError ? (
        <>
          <Text size="sm" className="text-typography-500">
            Não foi possível carregar mais.
          </Text>
          <Pressable onPress={() => fetchNextPage()}>
            <Text className="text-primary-600 font-body-medium">Tentar de novo</Text>
          </Pressable>
        </>
      ) : null}
    </VStack>
  );

  const empty =
    !showSkeletons && !isFetchNextPageError && visibleRooms.length === 0 && !hasNextPage ? (
      <SearchEmptyState onClear={clearAll} />
    ) : null;

  return (
    <Box className="bg-background-0 flex-1">
      <HStack className="items-center gap-3 px-4 py-3" style={{ paddingTop: insets.top + 8 }}>
        <Pressable onPress={() => router.back()} className="-ml-2 p-2">
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>

        <Input size="md" className="bg-background-200 h-14 flex-1 rounded-2xl px-4">
          <InputIcon as={Search} className="text-typography-500" />
          <InputField
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            placeholder="Pesquisar quartos"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => submitQuery()}
            className="placeholder:text-typography-500"
          />
          {query.length > 0 ? (
            <InputSlot onPress={() => setQuery('')}>
              <Icon as={X} size="sm" className="text-typography-400" />
            </InputSlot>
          ) : null}
        </Input>

        <Pressable
          onPress={() =>
            router.push({
              pathname: '/map',
              params: { ...filtersToParams(appliedFilters), q: debouncedQuery.trim() || undefined },
            })
          }
          accessibilityLabel="Ver no mapa"
          className="bg-background-200 items-center justify-center rounded-2xl p-5"
        >
          <Icon as={MapIcon} size={20} className="text-typography-700" />
        </Pressable>

        <Box className="relative">
          <Pressable
            onPress={() => setFiltersOpen(true)}
            className="bg-primary-500 items-center justify-center rounded-2xl p-5"
          >
            <Icon as={SlidersHorizontal} size={20} className="text-typography-0" />
          </Pressable>
          {activeFilterCount > 0 ? (
            <Box className="border-background-0 bg-primary-700 absolute -top-1 -right-1 h-5 min-w-5 items-center justify-center rounded-full border-2 px-1">
              <Text size="2xs" bold className="text-typography-0">
                {activeFilterCount}
              </Text>
            </Box>
          ) : null}
        </Box>
      </HStack>

      {isError && rooms.length === 0 ? (
        <SearchErrorState onRetry={() => refetch()} />
      ) : (
        <>
          <Box className="pb-4">
            <QuickCityChips
              activeCity={appliedFilters.city}
              onSelect={(city) => router.setParams({ city: city || undefined })}
            />
          </Box>

          <FlashList
            data={listData}
            renderItem={({ item, index }) => (
              <Box className="px-6 pb-6">
                {item ? (
                  <FadeInView index={Math.min(index, 5)}>
                    <RoomCard room={item} onPress={() => openRoom(item)} fullWidth />
                  </FadeInView>
                ) : (
                  <RoomCardSkeleton fullWidth />
                )}
              </Box>
            )}
            keyExtractor={(item, index) => item?.id ?? `skeleton-${index}`}
            ListHeaderComponent={header}
            ListEmptyComponent={empty}
            ListFooterComponent={footer}
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) {
                fetchNextPage();
              }
            }}
            onEndReachedThreshold={0.5}
            contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          />
        </>
      )}

      <SearchFiltersSheet
        isOpen={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={appliedFilters}
        rooms={rooms}
        query={debouncedQuery}
        hasNextPage={!!hasNextPage}
        onApply={applyFilters}
      />
    </Box>
  );
}
