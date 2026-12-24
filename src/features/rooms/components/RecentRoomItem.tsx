import { CircleCheck, MapPin } from 'lucide-react-native';
import { AppImage } from '@/components/feedback/AppImage';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { FavoriteHeart } from '@/features/favorites/components/FavoriteButton';
import { MatchBadge } from '@/features/match/components/MatchBadge';
import type { Room } from '@/features/rooms/schemas';
import { t } from '@/i18n';

import {
  bathroomLabel,
  formatAvailableFrom,
  formatPrice,
  photoSource,
  roomTypeLabels,
} from '../format';

function SpecChip({ children }: { children: React.ReactNode }) {
  return (
    <Box className="border-outline-100 bg-background-50 items-center justify-center rounded-lg border px-2 py-1">
      <Text size="sm" className="text-typography-400">
        {children}
      </Text>
    </Box>
  );
}

/**
 * Linha compacta (Guardados): foto pequena à esquerda e o essencial ao lado,
 * como as listas do iOS.
 */
function CompactRoomItem({
  room,
  saved,
  onPress,
  onToggleSave,
}: {
  room: Room;
  saved: boolean;
  onPress: (roomId: string) => void;
  onToggleSave: (roomId: string, saved: boolean) => void;
}) {
  return (
    <PressableScale onPress={() => onPress(room.id)}>
      <HStack className="items-center gap-4">
        <Box className="bg-background-100 h-24 w-24 overflow-hidden rounded-2xl">
          <AppImage source={photoSource(room.photos[0], 'thumb')} />
        </Box>
        <VStack className="flex-1 gap-1">
          <Text bold className="text-typography-700" numberOfLines={2}>
            {room.title}
          </Text>
          <HStack className="items-center gap-1">
            <Icon as={MapPin} size="sm" className="text-typography-500" />
            <Text size="sm" className="text-typography-500 flex-1" numberOfLines={1}>
              {room.area}
            </Text>
          </HStack>
          <Text size="sm" bold className="text-primary-600">
            {formatPrice(room.pricePerMonth)}
          </Text>
        </VStack>
        <FavoriteHeart
          saved={saved}
          onPress={() => onToggleSave(room.id, saved)}
          className="self-start p-1"
        />
      </HStack>
    </PressableScale>
  );
}

/**
 * Cartão da lista "Recentes". Recebe funções únicas do ecrã (abrir, guardar)
 * chamadas com o id, e o estado `saved` já calculado: sem queries por cartão.
 */
export function RecentRoomItem({
  room,
  saved,
  onPress,
  onToggleSave,
  compact = false,
  match,
}: {
  room: Room;
  /** Compatibilidade com o que o estudante procura (0 a 100). */
  match?: number;
  saved: boolean;
  onPress: (roomId: string) => void;
  onToggleSave: (roomId: string, saved: boolean) => void;
  /** Linha compacta (Guardados) em vez do cartão grande. */
  compact?: boolean;
}) {
  if (compact) {
    return (
      <CompactRoomItem room={room} saved={saved} onPress={onPress} onToggleSave={onToggleSave} />
    );
  }
  return (
    <PressableScale onPress={() => onPress(room.id)}>
      <VStack className="gap-4">
        <Box className="bg-background-100 relative h-52 w-full overflow-hidden rounded-2xl">
          <AppImage source={photoSource(room.photos[0], 'thumb')} />
          <Box className="border-outline-200 bg-background-0/80 absolute top-4 left-4 rounded-xl border px-4 py-3">
            <Text size="sm" bold className="text-primary-600">
              {formatPrice(room.pricePerMonth)}
            </Text>
          </Box>
          {match != null ? (
            <Box className="absolute bottom-4 left-4">
              <MatchBadge score={match} />
            </Box>
          ) : null}
        </Box>

        <VStack className="gap-4">
          <HStack className="items-center justify-between gap-2">
            <HStack className="flex-1 items-center gap-2">
              <Icon as={CircleCheck} size="md" className="text-primary-600" />
              <Text bold size="xl" className="text-typography-700 flex-1" numberOfLines={1}>
                {room.title}
              </Text>
            </HStack>
            <FavoriteHeart
              saved={saved}
              onPress={() => onToggleSave(room.id, saved)}
              className="p-1"
            />
          </HStack>

          <HStack className="items-center gap-2">
            <Icon as={MapPin} size="md" className="text-typography-500" />
            <Text size="sm" className="text-typography-500 flex-1" numberOfLines={1}>
              {room.area}
            </Text>
          </HStack>

          <HStack space="sm" className="flex-wrap">
            {room.billsIncluded ? <SpecChip>{t('Despesas incluídas')}</SpecChip> : null}
            <SpecChip>{roomTypeLabels[room.roomType]}</SpecChip>
            <SpecChip>{bathroomLabel(room.privateBathroom)}</SpecChip>
          </HStack>

          <Text size="xs" className="text-typography-400">
            {t('Disponível a partir de {{availableFrom}}', {
              availableFrom: formatAvailableFrom(room.availableFrom),
            })}
          </Text>
        </VStack>
      </VStack>
    </PressableScale>
  );
}
