import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { ChevronRight, User } from 'lucide-react-native';
import { useState } from 'react';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

import { type Resident, residentsLabel } from '../residents';
import { ResidentsSheet } from './ResidentsSheet';

const MAX_ICONS = 3;

/** "N pessoas vivem aqui": abre o painel. Sem moradores não aparece. */
export function ResidentsButton({ residents }: { residents: Resident[] }) {
  const [open, setOpen] = useState(false);
  if (residents.length === 0) return null;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={residentsLabel(residents.length)}
        className="border-primary-500 bg-primary-50 flex-row items-center gap-3 rounded-2xl border px-4 py-3"
      >
        <HStack>
          {[0, 1, 2].slice(0, Math.min(residents.length, MAX_ICONS)).map((i) => (
            <Box
              key={i}
              className={cn(
                'border-primary-50 bg-primary-500 h-8 w-8 items-center justify-center rounded-full border-2',
                i > 0 && '-ml-3',
              )}
            >
              <Icon as={User} size="sm" className="text-typography-0" />
            </Box>
          ))}
        </HStack>
        <Text className="text-primary-600 font-body-medium flex-1">
          {residentsLabel(residents.length)}
        </Text>
        <Icon as={ChevronRight} size="md" className="text-primary-600" />
      </Pressable>
      <ResidentsSheet residents={residents} isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
}
