import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { Bath, BedDouble, MapPin, MoreHorizontal } from 'lucide-react-native';
import { AppImage } from '@/components/feedback/AppImage';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { FavoriteButton, FavoriteHeart } from '@/features/favorites/components/FavoriteButton';
import { MatchBadge } from '@/features/match/components/MatchBadge';
import type { Room } from '@/features/rooms/schemas';
import { t } from '@/i18n';

import { bathroomLabel, formatPrice, photoSource, roomTypeLabels } from '../format';

const STATUS_CONFIG: Record<Room['status'], { label: string; bg: string; text: string }> = {
  available: { label: t('Disponível'), bg: 'bg-success-100', text: 'text-success-700' },
  paused: { label: t('Pausado'), bg: 'bg-warning-100', text: 'text-warning-700' },
  rented: { label: t('Arrendado'), bg: 'bg-background-100', text: 'text-typography-500' },
};

function RoomStatusBadge({ status }: { status: Room['status'] }) {
  const config = STATUS_CONFIG[status];
  return (
    <Box className={cn('rounded-lg px-2 py-1', config.bg)}>
      <Text size="sm" className={cn('font-body-medium', config.text)}>
        {config.label}
      </Text>
    </Box>
  );
}

function SaveButton({
  roomId,
  saved,
  onToggleSave,
}: {
  roomId: string;
  saved?: boolean;
  onToggleSave?: (roomId: string, saved: boolean) => void;
}) {
  // Em listas, o ecrã passa `saved`/`onToggleSave` (sem query em cada cartão).
  if (onToggleSave) {
    const isSaved = saved ?? false;
    return (
      <FavoriteHeart
        saved={isSaved}
        onPress={() => onToggleSave(roomId, isSaved)}
        className="p-1"
      />
    );
  }
  return <FavoriteButton roomId={roomId} className="p-1" />;
}

export function RoomCard({
  room,
  onPress,
  variant = 'default',
  onMore,
  saved,
  onToggleSave,
  fullWidth = false,
  match,
}: {
  room: Room;
  /** Compatibilidade com o que o estudante procura (0 a 100). */
  match?: number;
  /** Ocupa a largura toda (listas verticais); sem isto, largura do carrossel. */
  fullWidth?: boolean;
  /** Opcional só na variante `preview` (cartão não clicável). */
  onPress?: () => void;
  /** `preview`: pré-visualização ao publicar (sem toque nem botão de guardar). */
  variant?: 'default' | 'owner' | 'preview';
  onMore?: () => void;
  /** Estado de guardado vindo do ecrã (listas). Sem `onToggleSave`, o cartão lê-o sozinho. */
  saved?: boolean;
  onToggleSave?: (roomId: string, saved: boolean) => void;
}) {
  const isOwner = variant === 'owner';
  const isPreview = variant === 'preview';

  return (
    <PressableScale
      onPress={onPress}
      disabled={isPreview || !onPress}
      className={isOwner || fullWidth ? 'w-full' : 'w-72'}
    >
      <VStack className="gap-4">
        <Box className="bg-background-100 relative h-56 w-full overflow-hidden rounded-2xl">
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
          {isOwner && onMore ? (
            <Pressable
              onPress={onMore}
              className="border-outline-200 bg-background-0/80 absolute top-4 right-4 rounded-xl border p-2"
            >
              <Icon as={MoreHorizontal} size="md" className="text-typography-700" />
            </Pressable>
          ) : null}
        </Box>

        <VStack className="gap-4 px-2">
          <HStack className="items-center justify-between gap-2">
            <Text bold size="xl" className="text-typography-700 flex-1" numberOfLines={1}>
              {room.title}
            </Text>
            {isOwner ? (
              <RoomStatusBadge status={room.status} />
            ) : isPreview ? null : (
              <SaveButton roomId={room.id} saved={saved} onToggleSave={onToggleSave} />
            )}
          </HStack>

          <HStack className="items-center gap-2">
            <Icon as={MapPin} size="md" className="text-typography-500" />
            <Text size="sm" className="text-typography-500 flex-1" numberOfLines={1}>
              {room.area}
            </Text>
          </HStack>

          <HStack className="items-center gap-6">
            <HStack className="items-center gap-1">
              <Icon as={BedDouble} size="sm" className="text-typography-400" />
              <Text size="sm" className="text-typography-400">
                {roomTypeLabels[room.roomType]}
              </Text>
            </HStack>
            <HStack className="items-center gap-1">
              <Icon as={Bath} size="sm" className="text-typography-400" />
              <Text size="sm" className="text-typography-400">
                {bathroomLabel(room.privateBathroom)}
              </Text>
            </HStack>
          </HStack>
        </VStack>
      </VStack>
    </PressableScale>
  );
}
