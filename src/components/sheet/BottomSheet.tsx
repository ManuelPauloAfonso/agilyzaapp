import { type ReactNode, useEffect, useState } from 'react';
import { type LayoutChangeEvent, Modal, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Pressable } from '@/components/ui/pressable';
import { durations, easings, springs } from '@/theme/motion';

/** Fração da altura da folha a partir da qual o arrasto fecha. */
const DISMISS_RATIO = 0.3;
/** Velocidade mínima do arrasto para fechar mesmo sem chegar ao limiar. */
const DISMISS_VELOCITY = 900;
/** Posição inicial fora do ecrã quando a altura ainda não foi medida. */
const OFFSCREEN = 1000;

type RenderFn = (requestClose: (result: boolean) => void) => ReactNode;

/**
 * Folha de baixo reutilizável: entra a deslizar de baixo, fecha ao tocar no
 * fundo ou ao arrastar para baixo (gesto), e resolve `onClose` só depois de a
 * animação de saída terminar. Tudo na UI thread; "Reduzir movimento" salta a
 * animação.
 */
export function BottomSheet({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  /** Chamado depois de a folha sair, com o resultado (true = ação principal). */
  onClose: (result: boolean) => void;
  children: RenderFn;
}) {
  const [mounted, setMounted] = useState(false);

  const height = useSharedValue(0);
  const translateY = useSharedValue(0);

  // Monta/desmonta o Modal conforme `visible`, e anima a entrada.
  useEffect(() => {
    if (visible) {
      setMounted(true);
      translateY.value = height.value > 0 ? height.value : OFFSCREEN;
      const raf = requestAnimationFrame(() => {
        translateY.value = withSpring(0, springs.gentle);
      });
      return () => cancelAnimationFrame(raf);
    }
    setMounted(false);
    return undefined;
  }, [visible, height, translateY]);

  const onLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) height.value = h;
  };

  // Fecha: anima a saída e, no fim, devolve o controlo ao JS.
  const requestClose = (result: boolean) => {
    translateY.value = withTiming(
      height.value,
      { duration: durations.base, easing: easings.inOut },
      (finished) => {
        if (finished) scheduleOnRN(onClose, result);
      },
    );
  };

  const pan = Gesture.Pan()
    .activeOffsetY([-10, 10])
    .onUpdate((e) => {
      if (e.translationY > 0) translateY.value = e.translationY;
    })
    .onEnd((e) => {
      if (e.translationY > height.value * DISMISS_RATIO || e.velocityY > DISMISS_VELOCITY) {
        scheduleOnRN(requestClose, false);
      } else {
        translateY.value = withSpring(0, springs.gentle);
      }
    });

  const backdropStyle = useAnimatedStyle(() => ({
    opacity:
      height.value > 0
        ? interpolate(translateY.value, [0, height.value], [1, 0], Extrapolation.CLAMP)
        : 0,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent>
      <View style={styles.fill}>
        <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
          <Pressable
            style={styles.fill}
            onPress={() => requestClose(false)}
            accessibilityLabel="Fechar"
            className="bg-black/50"
          />
        </Animated.View>

        <GestureDetector gesture={pan}>
          <Animated.View
            onLayout={onLayout}
            style={[styles.sheet, sheetStyle]}
            className="bg-background-0 rounded-t-3xl"
          >
            {children(requestClose)}
          </Animated.View>
        </GestureDetector>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingBottom: 0,
  },
});
