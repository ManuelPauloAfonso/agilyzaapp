import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { Check } from 'lucide-react-native';
import type React from 'react';

import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';

export function SelectableCard({
  selected,
  onPress,
  icon,
  title,
  subtitle,
}: {
  selected: boolean;
  onPress: () => void;
  icon: React.ElementType;
  title: string;
  subtitle: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={cn(
        'w-full rounded-2xl border p-6',
        selected
          ? 'border-primary-500 bg-primary-50 border-2'
          : 'border-outline-200 bg-background-0 border',
      )}
    >
      <VStack className="gap-3">
        <HStack className="items-start justify-between">
          <Icon as={icon} size="xl" className="text-primary-600" />
          {selected && <Icon as={Check} size="md" className="text-primary-600" />}
        </HStack>
        <Text bold size="lg" className="text-typography-900">
          {title}
        </Text>
        <Text size="sm" className="text-typography-500">
          {subtitle}
        </Text>
      </VStack>
    </Pressable>
  );
}
