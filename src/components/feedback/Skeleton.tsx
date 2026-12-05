import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { useEffect } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

/**
 * Bloco de skeleton único da app: cor neutra do tema (`bg-background-100`) e
 * pulsação suave. A forma (altura, largura, raio) vem do `className`, igual à
 * do conteúdo real.
 *
 * As classes ficam numa `View` normal (o NativeWind não as aplica de forma
 * fiável num `Animated.View` no iOS); a pulsação é uma camada branca
 * (background-0) por cima, animada só com `style`.
 */
export function Skeleton({
  className,
  style,
}: {
  className?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
    return () => cancelAnimation(pulse);
  }, [pulse]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: pulse.value * 0.5 }));

  return (
    <View style={style} className={cn('bg-background-100 overflow-hidden rounded', className)}>
      <Animated.View pointerEvents="none" style={[styles.overlay, overlayStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Branco = background-0 do tema.
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: '#FFFFFF' },
});
