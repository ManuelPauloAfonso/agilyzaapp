import { MapPin } from 'lucide-react-native';

import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

import { useStudentLocation } from '../hooks';
import type { Booking } from '../schemas';

/** "📍 Lisboa, Portugal" — onde o estudante está. Sem dados, não mostra nada. */
export function StudentLocation({ booking }: { booking: Booking }) {
  const location = useStudentLocation(booking);
  if (!location) return null;
  return (
    <HStack className="items-center gap-1">
      <Icon as={MapPin} size="sm" className="text-typography-400" />
      <Text size="sm" className="text-typography-500 flex-1" numberOfLines={1}>
        {location}
      </Text>
    </HStack>
  );
}
