import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { ScrollView } from 'react-native';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/text';
import type { RoomType } from '@/features/rooms/schemas';
import { t } from '@/i18n';

export type CategoryKey = 'all' | RoomType;

const CATEGORIES: { key: CategoryKey; label: string }[] = [
  { key: 'all', label: t('Todos') },
  { key: 'single', label: t('Quarto individual') },
  { key: 'double', label: t('Quarto duplo') },
  { key: 'studio', label: t('Estúdio') },
  { key: 't1', label: 'T1' },
];

export function CategoryChips({
  active,
  onChange,
}: {
  active: CategoryKey;
  onChange: (key: CategoryKey) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
      {CATEGORIES.map((category) => {
        const isActive = active === category.key;
        return (
          <PressableScale
            key={category.key}
            onPress={() => onChange(category.key)}
            className={cn(
              'items-center justify-center rounded-2xl border px-5 py-4',
              isActive ? 'border-primary-500 bg-primary-50' : 'border-outline-200 bg-background-0',
            )}
          >
            <Text
              size="sm"
              className={isActive ? 'text-primary-600 font-body-medium' : 'text-typography-500'}
            >
              {category.label}
            </Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}
