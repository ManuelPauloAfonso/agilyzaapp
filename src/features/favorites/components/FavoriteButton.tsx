import { Heart } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { springs } from '@/theme/motion';

import { useSaveRoom } from '../hooks';

/**
 * Coração de guardar/remover dos guardados, partilhado pelo cartão e pelo
 * detalhe. Cheio a primary quando guardado; outline quando não. Faz um "pop"
 * na troca de estado (e a háptica leve é disparada pelo `useToggleFavorite`).
 * Visitantes disparam a folha "Inicia sessão para continuar".
 */
export function FavoriteButton({ roomId, className }: { roomId: string; className?: string }) {
  const { saved, toggle } = useSaveRoom(roomId);
  const reduceMotion = useReducedMotion();
  const pop = useSharedValue(1);
  const prevSaved = useRef(saved);

  // "Pop" quando o estado muda (ignora a montagem inicial).
  useEffect(() => {
    const previous = prevSaved.current;
    prevSaved.current = saved;
    if (previous === saved || reduceMotion) return;
    pop.value = withSequence(withSpring(1.3, springs.pop), withSpring(1, springs.pop));
  }, [saved, pop, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pop.value }],
  }));

  return (
    <Pressable
      onPress={toggle}
      accessibilityRole="button"
      accessibilityLabel={saved ? 'Remover dos guardados' : 'Guardar quarto'}
      className={className}
    >
      <Animated.View style={animatedStyle}>
        <Icon
          as={Heart}
          size="md"
          fill={saved ? 'currentColor' : 'none'}
          className={saved ? 'text-primary-600' : 'text-typography-400'}
        />
      </Animated.View>
    </Pressable>
  );
}
