import type React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { springs } from '@/theme/motion';

import { Pressable } from './pressable';

type PressableScaleProps = React.ComponentProps<typeof Pressable> & {
  /** Escala no toque (default 0.97). */
  scaleTo?: number;
  /** Estilo aplicado à camada animada (transform); as classes ficam no `Pressable`. */
  style?: StyleProp<ViewStyle>;
};

/**
 * `Pressable` com feedback de toque suave (scale). Mantém a API e as classes
 * (NativeWind) do `Pressable` do gluestack, mas anima a escala na UI thread sem
 * re-renders. Com "Reduzir movimento" ativo, não anima.
 *
 * O transform fica numa `Animated.View` (o NativeWind não aplica classes de
 * forma fiável num `Animated.View` no iOS); as classes de tamanho/cor ficam no
 * `Pressable` por dentro.
 */
export function PressableScale({
  scaleTo = 0.97,
  style,
  onPressIn,
  onPressOut,
  disabled,
  children,
  ...rest
}: PressableScaleProps) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handleIn = () => {
    if (!reduceMotion) scale.value = withSpring(scaleTo, springs.press);
  };
  const handleOut = () => {
    if (!reduceMotion) scale.value = withSpring(1, springs.press);
  };

  return (
    <Animated.View style={[style, animatedStyle]}>
      <Pressable
        disabled={disabled}
        onPressIn={(e) => {
          handleIn();
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          handleOut();
          onPressOut?.(e);
        }}
        {...rest}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
