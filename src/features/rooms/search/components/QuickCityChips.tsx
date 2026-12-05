import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { ScrollView } from 'react-native';

import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

import { QUICK_CITIES } from '../params';

export function QuickCityChips({
  activeCity,
  onSelect,
}: {
  activeCity?: string;
  onSelect: (city?: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-2 px-6"
    >
      {QUICK_CITIES.map((city) => {
        const isActive = activeCity === city;
        return (
          <Pressable
            key={city}
            onPress={() => onSelect(isActive ? undefined : city)}
            className={cn(
              'items-center justify-center rounded-2xl border px-5 py-4',
              isActive ? 'border-primary-500 bg-primary-50' : 'border-outline-200 bg-background-0',
            )}
          >
            <Text
              size="sm"
              className={isActive ? 'text-primary-600 font-body-medium' : 'text-typography-500'}
            >
              {city}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
