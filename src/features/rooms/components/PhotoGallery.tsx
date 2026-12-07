import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';

import { AppImage } from '@/components/feedback/AppImage';
import { Box } from '@/components/ui/box';

import { photoSource } from '../format';
import type { RoomPhoto } from '../schemas';

const INDICATOR_MARGIN = 24;
const INDICATOR_HEIGHT = 3;

/**
 * Galeria de fotos do quarto: swipe horizontal com paginação e um indicador
 * (barra segmentada) que acompanha o deslocamento na UI thread — sem re-renders.
 * Com "Reduzir movimento" o indicador fica estático (sem animação).
 */
export function PhotoGallery({ photos, className }: { photos: RoomPhoto[]; className?: string }) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const scrollX = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x;
    },
  });

  const trackWidth = width - INDICATOR_MARGIN * 2;
  const segmentWidth = photos.length > 0 ? trackWidth / photos.length : 0;

  const fillStyle = useAnimatedStyle(() => {
    const progress = width > 0 ? scrollX.value / width : 0;
    return { transform: [{ translateX: progress * segmentWidth }] };
  });

  if (photos.length === 0) {
    return <AppImage source={null} className={className} />;
  }

  return (
    <View className={className} style={styles.root}>
      <Animated.ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        decelerationRate="fast"
      >
        {photos.map((photo) => (
          <Box key={photo.publicId ?? photo.url} style={{ width }} className="h-full">
            <AppImage source={photoSource(photo, 'full')} />
          </Box>
        ))}
      </Animated.ScrollView>

      {/* Véu escuro para contraste com o botão voltar/favorito. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none" className="bg-black/30" />

      {photos.length > 1 ? (
        <View
          style={[styles.track, { width: trackWidth }]}
          className="bg-background-0/40 rounded-full"
        >
          <Animated.View
            style={[styles.fill, { width: segmentWidth }, reduceMotion ? undefined : fillStyle]}
            className="bg-background-0 rounded-full"
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'relative' },
  track: {
    position: 'absolute',
    bottom: 16,
    left: INDICATOR_MARGIN,
    height: INDICATOR_HEIGHT,
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
});
