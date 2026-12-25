import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import {
  Bath,
  BedDouble,
  Building2,
  ChevronLeft,
  Cigarette,
  CigaretteOff,
  CircleCheck,
  House,
  MapPin,
  Moon,
  PartyPopper,
  PawPrint,
  ScrollText,
  Sofa,
  Sparkles,
  Users,
} from 'lucide-react-native';
import type React from 'react';
import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Extrapolation,
  FadeIn,
  interpolate,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { DetailLoading } from '@/components/feedback/LoadFailedNotice';
import { RoomDetailSkeleton } from '@/components/feedback/skeletons';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { FavoriteButton } from '@/features/favorites/components/FavoriteButton';
import { RoomMatchCard } from '@/features/match/components/RoomMatchCard';
import { ResidentsSection } from '@/features/roommates/components/ResidentsSection';
import { PhotoGallery } from '@/features/rooms/components/PhotoGallery';
import { FAB_SIZE, RoomActionsFab } from '@/features/rooms/components/RoomActionsFab';
import { RoomAreaMap } from '@/features/rooms/components/RoomAreaMap';
import {
  bathroomLabel,
  floorLabel,
  formatPrice,
  houseRoomsLabel,
  roomTypeLabels,
} from '@/features/rooms/format';
import { useRoom } from '@/features/rooms/hooks';
import { hasMapLocation } from '@/features/rooms/map';
import {
  groupRules,
  isRulePreset,
  type RoomRulePreset,
  roomRuleLabel,
} from '@/features/rooms/rules';
import { t } from '@/i18n';
import { isFinalError } from '@/lib/errors';
import { durations } from '@/theme/motion';

const RULE_ICONS: Record<RoomRulePreset, React.ElementType> = {
  no_smoking: CigaretteOff,
  smoking: Cigarette,
  no_pets: PawPrint,
  pets: PawPrint,
  no_visits: Users,
  visits: Users,
  couples: Users,
  no_parties: PartyPopper,
  quiet_hours: Moon,
  clean_common: Sparkles,
};

function RulesSection({ title, rules }: { title: string; rules: string[] }) {
  if (rules.length === 0) return null;
  return (
    <VStack className="gap-1">
      <Text bold className="text-typography-900">
        {title}
      </Text>
      <HStack space="sm" className="flex-wrap">
        {rules.map((rule) => (
          <SpecChip key={rule} icon={isRulePreset(rule) ? RULE_ICONS[rule] : ScrollText}>
            {roomRuleLabel(rule)}
          </SpecChip>
        ))}
      </HStack>
    </VStack>
  );
}

function SpecChip({ icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <HStack className="border-outline-100 bg-background-50 max-w-full items-center gap-1 rounded-lg border px-2 py-1">
      <Icon as={icon} size="sm" className="text-typography-400" />
      <Text size="sm" className="text-typography-500 shrink">
        {children}
      </Text>
    </HStack>
  );
}

/** Altura da foto do cabeçalho (h-96). */
const PHOTO_HEIGHT = 384;
/** Deslocamento máximo do efeito parallax (px). */
const MAX_PARALLAX = 80;

export default function RoomDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const roomQuery = useRoom(id, { live: true });
  const { data: room, error } = roomQuery;

  const [expanded, setExpanded] = useState(false);
  const reduceMotion = useReducedMotion();

  const scrollY = useSharedValue(0);

  // Scroll na UI thread: alimenta o parallax e a troca de cor da status bar
  // (sem setState por frame; a status bar só muda quando cruza o limiar).
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const parallaxStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          scrollY.value,
          [0, PHOTO_HEIGHT],
          [0, MAX_PARALLAX],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  // Ao puxar para baixo no topo (bounce do iOS), a foto estica para cima em vez
  // de deixar uma faixa branca por trás da status bar: sobe o topo do
  // cabeçalho (marginTop) e aumenta a altura na mesma medida.
  const stretchStyle = useAnimatedStyle(() => {
    const pull = Math.min(scrollY.value, 0);
    return { marginTop: pull, height: PHOTO_HEIGHT - pull };
  });

  // Status bar clara enquanto a foto está por trás dela; escura quando o
  // conteúdo branco sobe. A mudança só acontece quando cruza o limiar.
  useAnimatedReaction(
    () => scrollY.value < PHOTO_HEIGHT - insets.top - 24,
    (overPhoto, previous) => {
      if (previous !== null && previous !== overPhoto) {
        scheduleOnRN(setStatusBarStyle, overPhoto ? 'light' : 'dark', true);
      }
    },
  );

  // Ao entrar o conteúdo está no topo (status bar clara sobre a foto); ao sair
  // volta a escura (o resto da app é claro).
  // Sem quarto (a carregar ou "não encontrado") o fundo é branco: texto escuro.
  const hasRoom = !!room;
  useFocusEffect(
    useCallback(() => {
      if (!hasRoom) return;
      setStatusBarStyle('light', true);
      return () => setStatusBarStyle('dark', true);
    }, [hasRoom]),
  );

  if (!room && !isFinalError(error)) {
    return (
      <DetailLoading queries={[roomQuery]}>
        <RoomDetailSkeleton />
      </DetailLoading>
    );
  }

  if (!room) {
    return (
      <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
        <Text bold size="lg" className="text-typography-900">
          {t('Quarto não encontrado')}
        </Text>
        <Text size="sm" className="text-typography-500 text-center">
          {t('Este quarto pode já não estar disponível.')}
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="bg-primary-500 mt-2 rounded-2xl px-6 py-3"
        >
          <Text bold className="text-typography-0">
            {t('Voltar')}
          </Text>
        </Pressable>
      </Box>
    );
  }

  const { prohibitions, conditions } = groupRules(room.rules);

  return (
    <Box className="bg-background-0 flex-1">
      <Animated.ScrollView
        onScroll={scrollHandler}
        contentContainerStyle={{ paddingBottom: FAB_SIZE + 24 + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho com galeria (swipe) e parallax ao fazer scroll. */}
        <Animated.View style={[styles.header, stretchStyle]}>
          <Animated.View
            entering={reduceMotion ? undefined : FadeIn.duration(durations.base)}
            style={[styles.parallax, parallaxStyle]}
          >
            <PhotoGallery photos={room.photos} className="h-full w-full" />
          </Animated.View>

          <HStack
            className="absolute inset-x-0 top-0 items-center px-4"
            style={{ paddingTop: insets.top + 8 }}
          >
            <Pressable onPress={() => router.back()} className="-ml-2 p-2">
              <Icon as={ChevronLeft} size="xl" className="text-typography-0" />
            </Pressable>
            <Text className="text-typography-0 font-body-medium flex-1">
              {t('Detalhe do quarto')}
            </Text>
            <FavoriteButton
              roomId={room.id}
              className="bg-background-0/80 -mr-2 rounded-full p-2"
            />
          </HStack>

          <Box className="bg-background-0/80 absolute bottom-6 left-6 rounded-2xl px-4 py-3">
            <Text bold className="text-primary-600">
              {formatPrice(room.pricePerMonth)}
            </Text>
          </Box>
        </Animated.View>

        {/* Detalhes */}
        <VStack className="gap-6 px-6 pt-6">
          <HStack className="items-center gap-2">
            <Icon as={CircleCheck} size="md" className="text-primary-600" />
            <Text bold size="xl" className="text-typography-900 flex-1">
              {room.title}
            </Text>
          </HStack>

          <HStack className="items-center gap-2">
            <Icon as={MapPin} size="md" className="text-typography-500" />
            <Text className="text-typography-500 flex-1">
              {room.area.includes(room.city) ? room.area : `${room.area}, ${room.city}`}
            </Text>
          </HStack>

          <RoomMatchCard room={room} />

          {hasMapLocation(room) ? (
            <RoomAreaMap
              room={room}
              onPress={() => router.push({ pathname: '/map', params: { focus: room.id } })}
            />
          ) : null}

          <HStack space="sm" className="flex-wrap">
            <SpecChip icon={Sofa}>{room.furnished ? t('Mobilado') : t('Não mobilado')}</SpecChip>
            <SpecChip icon={BedDouble}>{roomTypeLabels[room.roomType]}</SpecChip>
            <SpecChip icon={Bath}>{bathroomLabel(room.privateBathroom)}</SpecChip>
            <SpecChip icon={CircleCheck}>
              {room.billsIncluded ? t('Despesas incluídas') : t('Despesas não incluídas')}
            </SpecChip>
            <SpecChip icon={Building2}>{floorLabel(room.floor)}</SpecChip>
            {room.houseRooms ? (
              <SpecChip icon={House}>{houseRoomsLabel(room.houseRooms)}</SpecChip>
            ) : null}
          </HStack>

          <ResidentsSection room={room} />

          <RulesSection title={t('Proibições')} rules={prohibitions} />
          <RulesSection title={t('Outras condições')} rules={conditions} />

          <VStack className="gap-1">
            <Text bold className="text-typography-900">
              {t('Descrição')}
            </Text>
            <Text className="text-typography-500" numberOfLines={expanded ? undefined : 4}>
              {room.description}
            </Text>
            {/* "Ver mais" só quando o texto não cabe nas 4 linhas. */}
            {(room.description?.length ?? 0) > 180 ? (
              <Pressable onPress={() => setExpanded((v) => !v)} className="py-1">
                <Text className="text-primary-600 font-body-medium">
                  {expanded ? t('Ver menos') : t('Ver mais')}
                </Text>
              </Pressable>
            ) : null}
          </VStack>
        </VStack>
      </Animated.ScrollView>

      <RoomActionsFab room={room} />
    </Box>
  );
}

const styles = StyleSheet.create({
  header: { position: 'relative', width: '100%', height: PHOTO_HEIGHT, overflow: 'hidden' },
  // A galeria sangra para cima para o parallax não deixar faixa vazia em cima.
  parallax: { position: 'absolute', left: 0, right: 0, top: -MAX_PARALLAX, bottom: 0 },
});
