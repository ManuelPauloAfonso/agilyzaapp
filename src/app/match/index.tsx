import { FlashList } from '@shopify/flash-list';
import { Redirect, useRouter } from 'expo-router';
import { ChevronLeft, HeartHandshake, ListFilter, MapPin, Search } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppImage } from '@/components/feedback/AppImage';
import { LoadFailedNotice } from '@/components/feedback/LoadFailedNotice';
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
import { MatchStatusBadge } from '@/features/match/components/MatchStatusBadge';
import { useMyMatches } from '@/features/match/hooks';
import type { Match, MatchStatus } from '@/features/match/schemas';
import { formatPrice } from '@/features/rooms/format';
import { matchesTextQuery } from '@/features/rooms/search/schemas';
import { useMyProfile } from '@/features/users/hooks';
import { t } from '@/i18n';

type Filter = 'all' | 'matched' | 'invited' | 'interested';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: t('Todos') },
  { key: 'matched', label: 'Matches' },
  { key: 'invited', label: t('Convites') },
  { key: 'interested', label: t('Com interesse') },
];

/** Convites por responder primeiro; os recusados e retirados não aparecem. */
const ORDER: Partial<Record<MatchStatus, number>> = { invited: 0, matched: 1, interested: 2 };
const rank = (item: Match) => ORDER[item.status] ?? 3;

function MatchCard({ item, onPress }: { item: Match; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <VStack className="gap-4">
        <Box className="bg-background-100 relative h-52 w-full overflow-hidden rounded-2xl">
          <AppImage source={item.room.photo || null} />
          <Box className="border-outline-200 bg-background-0/80 absolute top-4 left-4 rounded-xl border px-4 py-3">
            <Text size="sm" bold className="text-primary-600">
              {formatPrice(item.room.pricePerMonth)}
            </Text>
          </Box>
        </Box>
        <VStack className="gap-2">
          <Text bold size="xl" className="text-typography-700" numberOfLines={1}>
            {item.room.title}
          </Text>
          <HStack className="items-center gap-2">
            <Icon as={MapPin} size="md" className="text-typography-500" />
            <Text size="sm" className="text-typography-500 flex-1" numberOfLines={1}>
              {item.room.area}
            </Text>
          </HStack>
          <MatchStatusBadge status={item.status} side="student" />
        </VStack>
      </VStack>
    </Pressable>
  );
}

/** Estudante: quartos com interesse, convites recebidos e matches. */
export default function MatchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: profile } = useMyProfile();
  const mine = useMyMatches();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const filterAnchor = useRef<MenuAnchor>(null);

  const list = useMemo(
    () => (mine.data ?? []).filter((m) => m.status in ORDER).sort((a, b) => rank(a) - rank(b)),
    [mine.data],
  );
  const filtered = list.filter(
    (item) =>
      (filter === 'all' || item.status === filter) &&
      matchesTextQuery({ title: item.room.title, area: item.room.area, city: '' }, search),
  );

  if (profile?.accountType === 'landlord') return <Redirect href="/my-rooms" />;

  const loading = !mine.data;
  const header = (
    <HStack className="items-center gap-4 px-6 pt-2 pb-6">
      <Input size="md" className="bg-background-200 h-14 flex-1 rounded-2xl px-4">
        <InputIcon as={Search} className="text-typography-500" />
        <InputField
          value={search}
          onChangeText={setSearch}
          placeholder={t('Pesquisar')}
          className="placeholder:text-typography-500"
        />
      </Input>
      <View ref={filterAnchor} collapsable={false}>
        <Pressable
          onPress={() => setFilterOpen((v) => !v)}
          accessibilityLabel={t('Filtrar por estado')}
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
          accessibilityLabel={t('Voltar')}
          accessibilityRole="button"
          className="-ml-2 p-2"
        >
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium flex-1">Match</Text>
      </HStack>

      {loading ? (
        <VStack className="gap-6 px-6 pt-6">
          <LoadFailedNotice queries={[mine]} className="" />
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
            {t('Ainda não tem matches')}
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            {t(
              'Abra um quarto, veja quem vive na casa e toque em "Tenho interesse". Se o senhorio também tiver, é um match.',
            )}
          </Text>
          <Button onPress={() => router.navigate('/')} className="mt-2 h-12 rounded-2xl px-6">
            <ButtonText>{t('Ver quartos')}</ButtonText>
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
                {t('Sem resultados')}
              </Text>
              <Text size="sm" className="text-typography-500 text-center">
                {t('Não há quartos que correspondam à pesquisa.')}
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
