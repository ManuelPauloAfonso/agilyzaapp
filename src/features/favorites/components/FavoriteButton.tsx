import { Heart } from 'lucide-react-native';

import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { useSaveRoom } from '../hooks';

/**
 * Coração de guardar/remover dos guardados, partilhado pelo cartão e pelo
 * detalhe. Cheio a primary quando guardado; outline quando não. Visitantes
 * disparam o diálogo "Entre para continuar".
 */
export function FavoriteButton({ roomId, className }: { roomId: string; className?: string }) {
  const { saved, toggle } = useSaveRoom(roomId);

  return (
    <Pressable
      onPress={toggle}
      accessibilityRole="button"
      accessibilityLabel={saved ? 'Remover dos guardados' : 'Guardar quarto'}
      className={className}
    >
      <Icon
        as={Heart}
        size="md"
        fill={saved ? 'currentColor' : 'none'}
        className={saved ? 'text-primary-600' : 'text-typography-400'}
      />
    </Pressable>
  );
}
