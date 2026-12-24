import { AppleMaps } from 'expo-maps';
import { StyleSheet } from 'react-native';
import { Box } from '@/components/ui/box';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';

import { AREA_RADIUS_M, type MapRoom, roomCoordinates } from '../map';

/**
 * Zona aproximada do quarto no detalhe: um círculo de ~300 m, nunca um pino
 * exato. O mapa pequeno não se mexe; tocar abre o mapa grande nesse quarto.
 */
export function RoomAreaMap({ room, onPress }: { room: MapRoom; onPress: () => void }) {
  const center = roomCoordinates(room);
  return (
    <Box className="gap-2">
      <Box className="border-outline-100 bg-background-100 h-44 w-full overflow-hidden rounded-2xl border">
        <AppleMaps.View
          style={StyleSheet.absoluteFill}
          cameraPosition={{ coordinates: center, zoom: 14 }}
          colorScheme={AppleMaps.MapColorScheme.LIGHT}
          circles={[
            {
              id: room.id,
              center,
              radius: AREA_RADIUS_M,
              color: 'rgba(227, 10, 20, 0.15)',
              lineColor: '#E30A14',
              lineWidth: 1,
            },
          ]}
          uiSettings={{ compassEnabled: false, scaleBarEnabled: false, togglePitchEnabled: false }}
        />
        {/* Por cima do mapa: o toque abre o mapa grande (o pequeno não arrasta). */}
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={t('Ver no mapa')}
          style={StyleSheet.absoluteFill}
        />
      </Box>
      <Text size="sm" className="text-typography-500">
        {t('Zona aproximada. A morada exata é combinada com o senhorio.')}
      </Text>
    </Box>
  );
}
