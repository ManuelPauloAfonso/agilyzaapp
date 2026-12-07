import type React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { durations, STAGGER } from '@/theme/motion';

/**
 * Entrada suave (fade + subida) com atraso opcional para cascata (stagger).
 * Com "Reduzir movimento" ativo, entra de imediato sem animação.
 */
export function FadeInView({
  index = 0,
  stagger = STAGGER,
  style,
  children,
}: {
  index?: number;
  stagger?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <Animated.View
      style={style}
      entering={
        reduceMotion ? undefined : FadeInDown.duration(durations.base).delay(index * stagger)
      }
    >
      {children}
    </Animated.View>
  );
}
