import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  Cigarette,
  CircleCheck,
  MapPin,
  PawPrint,
  Sofa,
  Users,
} from 'lucide-react-native';
import type React from 'react';
import { useCallback, useState } from 'react';
import { type NativeScrollEvent, type NativeSyntheticEvent, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppImage } from '@/components/feedback/AppImage';
import { RoomDetailSkeleton } from '@/components/feedback/skeletons';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { FavoriteButton } from '@/features/favorites/components/FavoriteButton';
import { FAB_SIZE, RoomActionsFab } from '@/features/rooms/components/RoomActionsFab';
import {
  bathroomLabel,
  floorLabel,
  formatPrice,
  photoSource,
  roomRuleLabels,
  roomTypeLabels,
} from '@/features/rooms/format';
import { useRoom } from '@/features/rooms/hooks';

function SpecChip({ icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <HStack className="border-outline-100 bg-background-50 items-center gap-1 rounded-lg border px-2 py-1">
      <Icon as={icon} size="sm" className="text-typography-400" />
      <Text size="sm" className="text-typography-500">
        {children}
      </Text>
    </HStack>
  );
}

/** Altura da foto do cabeçalho (h-96). */
const PHOTO_HEIGHT = 384;

export default function RoomDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: room, isPending, isError } = useRoom(id);

  const [expanded, setExpanded] = useState(false);

  // Status bar clara enquanto a foto (h-96) está por trás dela; escura quando o
  // conteúdo branco sobe. Volta a escura ao sair do ecrã (o resto é claro).
  const [overPhoto, setOverPhoto] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(overPhoto ? 'light' : 'dark', true);
      return () => setStatusBarStyle('dark', true);
    }, [overPhoto]),
  );
  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = e.nativeEvent.contentOffset.y < PHOTO_HEIGHT - insets.top - 24;
    if (next !== overPhoto) setOverPhoto(next);
  };

  if (isPending) {
    return <RoomDetailSkeleton />;
  }

  if (isError || !room) {
    return (
      <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
        <Text bold size="lg" className="text-typography-900">
          Quarto não encontrado
        </Text>
        <Text size="sm" className="text-typography-500 text-center">
          Este quarto pode já não estar disponível.
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="bg-primary-500 mt-2 rounded-2xl px-6 py-3"
        >
          <Text bold className="text-typography-0">
            Voltar
          </Text>
        </Pressable>
      </Box>
    );
  }

  return (
    <Box className="bg-background-0 flex-1">
      <ScrollView
        onScroll={handleScroll}
        scrollEventThrottle={32}
        contentContainerStyle={{ paddingBottom: FAB_SIZE + 24 + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho com foto */}
        <Box className="relative h-96 w-full overflow-hidden">
          <AppImage source={photoSource(room.photos[0], 'full')} />
          <Box className="absolute inset-0 bg-black/30" />

          <HStack
            className="absolute inset-x-0 top-0 items-center px-4"
            style={{ paddingTop: insets.top + 8 }}
          >
            <Pressable onPress={() => router.back()} className="-ml-2 p-2">
              <Icon as={ArrowLeft} size="md" className="text-typography-0" />
            </Pressable>
            <Text className="text-typography-0 font-body-medium flex-1">Detalhe do quarto</Text>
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
        </Box>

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
            <Text className="text-typography-500 flex-1">{room.area}</Text>
          </HStack>

          <HStack space="sm" className="flex-wrap">
            <SpecChip icon={Sofa}>{room.furnished ? 'Mobilado' : 'Não mobilado'}</SpecChip>
            <SpecChip icon={BedDouble}>{roomTypeLabels[room.roomType]}</SpecChip>
            <SpecChip icon={Bath}>{bathroomLabel(room.privateBathroom)}</SpecChip>
            <SpecChip icon={CircleCheck}>
              {room.billsIncluded ? 'Despesas incluídas' : 'Despesas não incluídas'}
            </SpecChip>
            <SpecChip icon={Building2}>{floorLabel(room.floor)}</SpecChip>
          </HStack>

          {room.rules.length > 0 ? (
            <VStack className="gap-1">
              <Text bold className="text-typography-900">
                Regras da casa
              </Text>
              <HStack space="sm" className="flex-wrap">
                {room.rules.map((rule) => (
                  <SpecChip
                    key={rule}
                    icon={rule === 'smoking' ? Cigarette : rule === 'pets' ? PawPrint : Users}
                  >
                    {roomRuleLabels[rule]}
                  </SpecChip>
                ))}
              </HStack>
            </VStack>
          ) : null}

          <VStack className="gap-1">
            <Text bold className="text-typography-900">
              Descrição
            </Text>
            <Text className="text-typography-500" numberOfLines={expanded ? undefined : 4}>
              {room.description}
            </Text>
            <Pressable onPress={() => setExpanded((v) => !v)}>
              <Text className="text-primary-600 font-body-medium">
                {expanded ? 'Ver menos' : 'Ver mais'}
              </Text>
            </Pressable>
          </VStack>

          {/* Mapa (placeholder) */}
          <Box className="border-outline-100 bg-background-100 h-48 w-full items-center justify-center overflow-hidden rounded-2xl border">
            <Icon as={MapPin} size="xl" className="text-primary-600" />
            <Text bold className="text-typography-700 mt-2">
              {room.area}
            </Text>
            <Text size="xs" className="text-typography-400">
              Mapa em breve
            </Text>
          </Box>
        </VStack>
      </ScrollView>

      <RoomActionsFab room={room} />
    </Box>
  );
}
