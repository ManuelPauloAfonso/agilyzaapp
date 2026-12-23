import { FlashList } from '@shopify/flash-list';
import { Redirect, useRouter } from 'expo-router';
import {
  ChevronLeft,
  HeartHandshake,
  ListFilter,
  MapPin,
  Search,
  SlidersHorizontal,
} from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppImage } from '@/components/feedback/AppImage';
import { BookingCardSkeleton } from '@/components/feedback/skeletons';
import { DropdownMenu, type MenuAnchor } from '@/components/menu/DropdownMenu';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Input, InputField, InputIcon } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { MatchBadge, MatchReasons, MatchStatusBadge } from '@/features/match/components/MatchBadge';
import { useCompatibleRooms, useMyMatches, usePreferences } from '@/features/match/hooks';
import { type MatchItem, matchItems } from '@/features/match/items';
import { formatPrice } from '@/features/rooms/format';
import { matchesTextQuery } from '@/features/rooms/search/schemas';
import { useMyProfile } from '@/features/users/hooks';

type Filter = 'all' | 'matched' | 'invited' | 'interested';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'matched', label: 'Matches' },
  { key: 'invited', label: 'Convites' },
  { key: 'interested', label: 'Com interesse' },
];

function MatchCard({ item, onPress }: { item: MatchItem; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <VStack className="gap-4">
        <Box className="bg-background-100 relative h-52 w-full overflow-hidden rounded-2xl">
          <AppImage source={item.photo} />
          <Box className="border-outline-200 bg-background-0/80 absolute top-4 left-4 rounded-xl border px-4 py-3">
            <Text size="sm" bold className="text-primary-600">
              {formatPrice(item.pricePerMonth)}
            </Text>
          </Box>
        </Box>
        <VStack className="gap-2">
          <Text bold size="xl" className="text-typography-700" numberOfLines={1}>
            {item.title}
          </Text>
          <HStack className="items-center gap-2">
            <Icon as={MapPin} size="md" className="text-typography-500" />
            <Text size="sm" className="text-typography-500 flex-1" numberOfLines={1}>
              {item.area}
            </Text>
          </HStack>
          <HStack className="flex-wrap items-center gap-2">
            {item.score != null ? <MatchBadge score={item.score} /> : null}
            {item.status ? <MatchStatusBadge status={item.status} side="student" /> : null}
          </HStack>
          <MatchReasons reasons={item.reasons} />
        </VStack>
      </VStack>
    </Pressable>
  );
}

/** Estudante: quartos compatíveis, convites recebidos e matches. */
export default function MatchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: profile } = useMyProfile();
  const prefs = usePreferences();
  const rooms = useCompatibleRooms();
  const mine = useMyMatches();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const filterAnchor = useRef<MenuAnchor>(null);

  const list = useMemo(
    () => matchItems(rooms.matches, mine.data ?? []),
    [rooms.matches, mine.data],
  );
  const filtered = list.filter(
    (item) =>
      (filter === 'all' || item.status === filter) &&
      matchesTextQuery({ title: item.title, area: item.area, city: '' }, search),
  );

  if (profile?.accountType === 'landlord') return <Redirect href="/my-rooms" />;

  const hasPrefs = !!prefs.data;
  const loading = prefs.isPending || mine.isPending || (hasPrefs && rooms.isPending);
  const failed = prefs.isError || (mine.isError && !mine.data) || (rooms.isError && !rooms.data);

  const retry = () => {
    void prefs.refetch();
    void mine.refetch();
    if (hasPrefs) void rooms.refetch();
  };

  const header = (
    <HStack className="items-center gap-4 px-6 pt-2 pb-6">
      <Input size="md" className="bg-background-200 h-14 flex-1 rounded-2xl px-4">
        <InputIcon as={Search} className="text-typography-500" />
        <InputField
          value={search}
          onChangeText={setSearch}
          placeholder="Pesquisar"
          className="placeholder:text-typography-500"
        />
      </Input>
      <View ref={filterAnchor} collapsable={false}>
        <Pressable
          onPress={() => setFilterOpen((v) => !v)}
          accessibilityLabel="Filtrar por estado"
          className="bg-primary-500 items-center justify-center rounded-2xl p-5"
        >
          <Icon as={ListFilter} size={20} className="text-typography-0" />
        </Pressable>
      </View>
      <DropdownMenu
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        anchorRef={filterAnchor}
        options={FILTERS}
        selected={filter}
        onSelect={setFilter}
      />
    </HStack>
  );

  return (
    <Box className="bg-background-0 flex-1">
      <HStack className="items-center gap-2 px-4 py-3" style={{ paddingTop: insets.top + 8 }}>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
          accessibilityRole="button"
          className="-ml-2 p-2"
        >
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium flex-1">Match</Text>
        {hasPrefs ? (
          <Pressable
            onPress={() => router.push('/preferences')}
            accessibilityLabel="Alterar o que procuro"
            accessibilityRole="button"
            className="p-2"
          >
            <Icon as={SlidersHorizontal} size="md" className="text-typography-700" />
          </Pressable>
        ) : null}
      </HStack>

      {failed ? (
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Text bold size="lg" className="text-typography-900 text-center">
            Não foi possível carregar
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            Verifique a sua ligação e tente de novo.
          </Text>
          <Button onPress={retry} className="mt-2 h-12 rounded-2xl px-6">
            <ButtonText>Tentar de novo</ButtonText>
          </Button>
        </VStack>
      ) : loading ? (
        <VStack className="gap-6 px-6 pt-6">
          {[0, 1, 2].map((i) => (
            <BookingCardSkeleton key={i} />
          ))}
        </VStack>
      ) : list.length === 0 ? (
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Box className="bg-primary-50 h-16 w-16 items-center justify-center rounded-full">
            <Icon as={HeartHandshake} size="xl" className="text-primary-600" />
          </Box>
          <Text bold size="lg" className="text-typography-900 text-center">
            {hasPrefs ? 'Ainda não há quartos compatíveis' : 'Encontre o quarto certo para si'}
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            {hasPrefs
              ? 'Experimente aumentar o orçamento ou mudar a data. Os quartos novos aparecem aqui.'
              : 'Diga o que procura e veja que quartos combinam consigo. Se o senhorio também tiver interesse, é um match.'}
          </Text>
          <Button
            onPress={() => router.push('/preferences')}
            className="mt-2 h-12 rounded-2xl px-6"
          >
            <ButtonText>{hasPrefs ? 'Alterar o que procuro' : 'Dizer o que procuro'}</ButtonText>
          </Button>
        </VStack>
      ) : (
        <FlashList
          data={filtered}
          renderItem={({ item }) => (
            <Box className="px-6 pb-8">
              <MatchCard item={item} onPress={() => router.push(`/room/${item.roomId}`)} />
            </Box>
          )}
          keyExtractor={(item) => item.roomId}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <VStack className="items-center gap-2 px-8 pt-12">
              <Text bold className="text-typography-900 text-center">
                Sem resultados
              </Text>
              <Text size="sm" className="text-typography-500 text-center">
                Não há quartos que correspondam à pesquisa.
              </Text>
            </VStack>
          }
          contentContainerStyle={{ paddingTop: 8, paddingBottom: insets.bottom + 16 }}
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        />
      )}
    </Box>
  );
}
