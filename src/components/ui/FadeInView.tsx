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
  animate = true,
  style,
  children,
}: {
  index?: number;
  stagger?: number;
  /** `false` entra sem animação (ex.: itens montados durante o scroll de uma lista). */
  animate?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <Animated.View
      style={style}
      entering={
        reduceMotion || !animate
          ? undefined
          : FadeInDown.duration(durations.base).delay(index * stagger)
      }
    >
      {children}
    </Animated.View>
  );
}
