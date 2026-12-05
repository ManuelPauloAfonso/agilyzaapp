import { cn } from '@gluestack-ui/nativewind-utils/cn';

import { HStack } from '@/components/ui/hstack';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

export type SectionKey = 'featured' | 'nearby' | 'recommended';

const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: 'featured', label: 'Destaques' },
  { key: 'nearby', label: 'Perto de si' },
  { key: 'recommended', label: 'Recomendados' },
];

export function SectionTabs({
  active,
  onChange,
}: {
  active: SectionKey;
  onChange: (key: SectionKey) => void;
}) {
  return (
    <HStack className="border-outline-200 bg-background-0 w-full items-center rounded-2xl border p-1">
      {SECTIONS.map((section) => {
        const isActive = active === section.key;
        return (
          <Pressable
            key={section.key}
            onPress={() => onChange(section.key)}
            className={cn(
              'flex-1 items-center justify-center rounded-xl py-3',
              isActive ? 'bg-primary-500' : 'bg-transparent',
            )}
          >
            <Text size="sm" className={isActive ? 'text-typography-0' : 'text-typography-400'}>
              {section.label}
            </Text>
          </Pressable>
        );
      })}
    </HStack>
  );
}
