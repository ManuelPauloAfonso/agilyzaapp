/**
 * Substitutos do `@legendapp/motion` para o Actionsheet e o Toast do gluestack.
 *
 * O `@legendapp/motion` não anima com esta versão do React Native: o fundo das
 * folhas ficava 100 % opaco (ecrã preto) e o conteúdo parado fora do ecrã.
 * Aqui as animações são do Reanimated (entering/exiting) e as props do
 * legendapp (`initial`, `animate`, `exit`, `transition`) são ignoradas.
 *
 * Os estilos chegam já em `style` (o `cssInterop` converte o `className`), por
 * isso nenhum `Animated.View` depende de classes NativeWind.
 */
import React from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  type View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInUp,
  FadeOut,
  FadeOutUp,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';

type MotionOnlyProps = {
  initial?: unknown;
  animate?: unknown;
  exit?: unknown;
  transition?: unknown;
};

/** Sem animação de saída controlada: os filhos montam/desmontam diretamente. */
export function Presence({ children }: { children?: React.ReactNode }) {
  return <>{children}</>;
}

type ViewRef = React.ComponentRef<typeof View>;

/** Fundo das folhas: escuro a 50 %, com fade. Toque fecha (onPress do gluestack). */
export const BackdropPressable = React.forwardRef<
  ViewRef,
  PressableProps & MotionOnlyProps & { style?: StyleProp<ViewStyle> }
>(function BackdropPressable(
  { initial: _i, animate: _a, exit: _e, transition: _t, style, ...props },
  ref,
) {
  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      style={StyleSheet.absoluteFill}
    >
      <Pressable ref={ref} {...props} style={[style, styles.backdrop]} />
    </Animated.View>
  );
});

/** Conteúdo das folhas: sobe de baixo. */
export const SheetContentView = React.forwardRef<ViewRef, ViewProps & MotionOnlyProps>(
  function SheetContentView({ initial: _i, animate: _a, exit: _e, transition: _t, ...props }, ref) {
    return (
      <Animated.View
        ref={ref}
        entering={SlideInDown.duration(250)}
        exiting={SlideOutDown.duration(200)}
        {...props}
      />
    );
  },
);

/** Toast: entra e sai a deslizar de cima. */
export const ToastMotionView = React.forwardRef<ViewRef, ViewProps & MotionOnlyProps>(
  function ToastMotionView({ initial: _i, animate: _a, exit: _e, transition: _t, ...props }, ref) {
    return (
      <Animated.View
        ref={ref}
        entering={FadeInUp.duration(200)}
        exiting={FadeOutUp.duration(200)}
        {...props}
      />
    );
  },
);

const styles = StyleSheet.create({
  backdrop: { opacity: 0.5 },
});
