import type React from 'react';

import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';

export function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <VStack className="border-outline-100 bg-background-0 gap-3 rounded-2xl border p-4">
      {children}
    </VStack>
  );
}

export function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <HStack className="items-center gap-3">
      <Icon as={icon} size="md" className="text-typography-400" />
      <VStack className="flex-1 gap-0.5">
        <Text size="xs" className="text-typography-400">
          {label}
        </Text>
        <Text className="text-typography-700">{value}</Text>
      </VStack>
    </HStack>
  );
}
