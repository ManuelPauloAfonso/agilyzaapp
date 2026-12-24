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
import { t } from '@/i18n';
import { springs } from '@/theme/motion';

import { useSaveRoom } from '../hooks';

/**
 * Coração de guardar/remover, só visual: cheio a primary quando guardado,
 * outline quando não, com um "pop" na troca de estado. Nas listas, o ecrã lê
 * os guardados uma vez e passa `saved`/`onPress` (sem queries em cada cartão).
 */
export function FavoriteHeart({
  saved,
  onPress,
  className,
}: {
  saved: boolean;
  onPress: () => void;
  className?: string;
}) {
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
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={saved ? t('Remover dos guardados') : t('Guardar quarto')}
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

/**
 * Coração ligado aos guardados de um quarto (detalhe e cartões fora de listas
 * grandes). A háptica leve é disparada pelo `useToggleFavorite`; visitantes
 * veem a folha "Inicia sessão para continuar".
 */
export function FavoriteButton({ roomId, className }: { roomId: string; className?: string }) {
  const { saved, toggle } = useSaveRoom(roomId);
  return <FavoriteHeart saved={saved} onPress={toggle} className={className} />;
}
