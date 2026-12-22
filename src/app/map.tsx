import * as Location from 'expo-location';
import { AppleMaps } from 'expo-maps';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, MapPinOff } from 'lucide-react-native';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppImage } from '@/components/feedback/AppImage';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Pressable } from '@/components/ui/pressable';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { formatPrice, photoSource } from '@/features/rooms/format';
import { useRoomSearch } from '@/features/rooms/hooks';
import { initialCamera, type MapRoom, mapRooms, roomCoordinates } from '@/features/rooms/map';
import {
  parseQueryParam,
  parseSearchFilters,
  type SearchRouteParams,
} from '@/features/rooms/search/params';
import { filterRooms } from '@/features/rooms/search/schemas';
import { SHADOW } from '@/lib/shadows';

/** Páginas da pesquisa a carregar para o mapa (cada uma tem ~20 quartos). */
const MAX_PAGES = 5;
const CARD_GAP = 12;
const SIDE = 24;
const PRIMARY = '#E30A14';

/**
 * Mapa dos quartos (Apple Maps). Recebe os mesmos parâmetros da pesquisa
 * (filtros e `q`) e, opcionalmente, `focus` com o id de um quarto. Os quartos
 * aparecem como pinos na zona aproximada; em baixo há uma fila de cartões: ao
 * deslizar, o mapa vai até ao quarto; tocar no cartão abre o detalhe. Tocar num
 * pino (iOS 18+) escolhe o cartão.
 */
export default function MapScreen() {
  const params = useLocalSearchParams<SearchRouteParams & { focus?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const mapRef = useRef<AppleMaps.MapView>(null);
  const listRef = useRef<FlatList<MapRoom>>(null);

  // `params` só muda quando a rota muda: os filtros ficam estáveis entre renders.
  const filters = useMemo(() => parseSearchFilters(params), [params]);
  const query = parseQueryParam(params.q);
  const focusId = parseQueryParam(params.focus) || undefined;

  const { data, isPending, isError, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useRoomSearch(filters);
  const pages = data?.pages.length ?? 0;

  // O mapa mostra todos os resultados, não só a primeira página.
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && pages < MAX_PAGES) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, pages, fetchNextPage]);

  const rooms = useMemo(
    () => mapRooms(filterRooms(data?.pages.flatMap((page) => page.rooms) ?? [], filters, query)),
    [data, filters, query],
  );
  const [camera] = useState(() => initialCamera([], focusId));
  const [selectedId, setSelectedId] = useState<string | undefined>(focusId);
  const positioned = useRef(false);

  // Quando os quartos chegam, centra uma vez (no `focus` ou no meio deles).
  useEffect(() => {
    if (positioned.current || rooms.length === 0) return;
    positioned.current = true;
    void mapRef.current?.setCameraPosition(initialCamera(rooms, focusId));
    const index = focusId ? rooms.findIndex((room) => room.id === focusId) : -1;
    if (index > 0) {
      setTimeout(() => listRef.current?.scrollToIndex({ index, animated: false }), 0);
    }
  }, [rooms, focusId]);

  // "A minha localização" só se a permissão já foi dada (não pede aqui).
  const [showMe, setShowMe] = useState(false);
  useEffect(() => {
    void Location.getForegroundPermissionsAsync().then((p) => setShowMe(p.granted));
  }, []);

  const cardWidth = width - SIDE * 2;

  const select = (room: MapRoom, scrollList: boolean) => {
    setSelectedId(room.id);
    void mapRef.current?.setCameraPosition({ coordinates: roomCoordinates(room), zoom: 14 });
    if (scrollList) {
      const index = rooms.findIndex((r) => r.id === room.id);
      if (index >= 0) listRef.current?.scrollToIndex({ index, animated: true });
    }
  };

  const onCardsScrolled = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / (cardWidth + CARD_GAP));
    const room = rooms[index];
    if (room && room.id !== selectedId) select(room, false);
  };

  const markers = useMemo(
    () =>
      rooms.map((room) => ({
        id: room.id,
        coordinates: roomCoordinates(room),
        title: formatPrice(room.pricePerMonth),
        systemImage: 'house.fill',
        tintColor: PRIMARY,
      })),
    [rooms],
  );

  const loading = isPending || (isFetchingNextPage && rooms.length === 0);

  return (
    <Box className="bg-background-0 flex-1">
      <AppleMaps.View
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        cameraPosition={camera}
        markers={markers}
        colorScheme={AppleMaps.MapColorScheme.LIGHT}
        properties={{ isMyLocationEnabled: showMe, selectionEnabled: true }}
        uiSettings={{ myLocationButtonEnabled: showMe, compassEnabled: false }}
        onMarkerClick={(marker) => {
          const room = rooms.find((r) => r.id === marker.id);
          if (room) select(room, true);
        }}
      />

      {/* Cabeçalho: voltar + título, sobre o mapa. */}
      <HStack
        pointerEvents="box-none"
        className="absolute inset-x-0 top-0 items-center gap-3 px-4"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
          style={SHADOW.soft2}
          className="bg-background-0 rounded-full p-3"
        >
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Box style={SHADOW.soft2} className="bg-background-0 rounded-full px-4 py-3">
          <Text className="text-typography-900 font-body-medium">
            {loading
              ? 'A carregar quartos…'
              : `${rooms.length} ${rooms.length === 1 ? 'quarto' : 'quartos'} no mapa`}
          </Text>
        </Box>
        {isFetchingNextPage ? <Spinner color={PRIMARY} /> : null}
      </HStack>

      {/* Em baixo: cartões, ou o estado (a carregar, erro, vazio). */}
      <Box
        pointerEvents="box-none"
        className="absolute inset-x-0 bottom-0"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        {loading ? (
          <StateCard>
            <Spinner color={PRIMARY} />
          </StateCard>
        ) : isError && rooms.length === 0 ? (
          <StateCard>
            <Text bold className="text-typography-900 text-center">
              Não foi possível carregar os quartos
            </Text>
            <Button onPress={() => refetch()} className="h-12 rounded-2xl px-6">
              <ButtonText>Tentar de novo</ButtonText>
            </Button>
          </StateCard>
        ) : rooms.length === 0 ? (
          <StateCard>
            <Box className="bg-primary-50 h-12 w-12 items-center justify-center rounded-full">
              <Icon as={MapPinOff} size="lg" className="text-primary-600" />
            </Box>
            <Text bold className="text-typography-900 text-center">
              Sem quartos no mapa
            </Text>
            <Text size="sm" className="text-typography-500 text-center">
              Nenhum quarto desta pesquisa tem a zona marcada no mapa.
            </Text>
          </StateCard>
        ) : (
          <FlatList
            ref={listRef}
            data={rooms}
            horizontal
            keyExtractor={(room) => room.id}
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardWidth + CARD_GAP}
            decelerationRate="fast"
            contentContainerStyle={{ paddingHorizontal: SIDE, gap: CARD_GAP }}
            onMomentumScrollEnd={onCardsScrolled}
            getItemLayout={(_, index) => ({
              length: cardWidth + CARD_GAP,
              offset: (cardWidth + CARD_GAP) * index,
              index,
            })}
            renderItem={({ item }) => (
              <MapRoomCard
                room={item}
                width={cardWidth}
                selected={item.id === selectedId}
                onPress={() => router.push(`/room/${item.id}`)}
              />
            )}
          />
        )}
      </Box>
    </Box>
  );
}

function StateCard({ children }: { children: ReactNode }) {
  return (
    <VStack
      style={SHADOW.soft2}
      className="bg-background-0 mx-6 items-center gap-3 rounded-2xl px-6 py-6"
    >
      {children}
    </VStack>
  );
}

/** Cartão compacto (foto + preço + título + zona), no estilo do RecentRoomItem. */
function MapRoomCard({
  room,
  width,
  selected,
  onPress,
}: {
  room: MapRoom;
  width: number;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale onPress={onPress} style={{ width }}>
      <HStack
        style={SHADOW.soft2}
        className={`bg-background-0 items-center gap-4 rounded-2xl border p-3 ${
          selected ? 'border-primary-500' : 'border-outline-100'
        }`}
      >
        <Box className="bg-background-100 h-24 w-24 overflow-hidden rounded-xl">
          <AppImage source={photoSource(room.photos[0], 'thumb')} />
        </Box>
        <VStack className="flex-1 gap-1">
          <Text bold className="text-primary-600">
            {formatPrice(room.pricePerMonth)}
          </Text>
          <Text bold numberOfLines={2} className="text-typography-900">
            {room.title}
          </Text>
          <Text size="sm" numberOfLines={1} className="text-typography-500">
            {room.area.includes(room.city) ? room.area : `${room.area}, ${room.city}`}
          </Text>
        </VStack>
      </HStack>
    </PressableScale>
  );
}
