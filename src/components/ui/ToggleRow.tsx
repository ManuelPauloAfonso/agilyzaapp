import { cn } from '@gluestack-ui/nativewind-utils/cn';

import { SHADOW } from '@/lib/shadows';

import { Box } from './box';
import { HStack } from './hstack';
import { Pressable } from './pressable';
import { Text } from './text';
import { VStack } from './vstack';

function Toggle({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={() => {
        if (!disabled) onChange(!value);
      }}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      className={cn(
        'h-7 w-12 flex-row items-center rounded-full px-0.5',
        value ? 'bg-primary-500 justify-end' : 'bg-background-300 justify-start',
        disabled && 'opacity-50',
      )}
    >
      <Box style={SHADOW.soft1} className="bg-background-0 h-6 w-6 rounded-full" />
    </Pressable>
  );
}

/** Linha com interruptor (Perfil, preferências do match). */
export function ToggleRow({
  label,
  description,
  value,
  onChange,
  disabled,
}: {
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <HStack className="border-outline-100 bg-background-0 items-center justify-between rounded-2xl border px-4 py-4">
      <VStack className="flex-1 gap-0.5 pr-4">
        <Text className="text-typography-700">{label}</Text>
        {description ? (
          <Text size="xs" className="text-typography-400">
            {description}
          </Text>
        ) : null}
      </VStack>
      <Toggle label={label} value={value} onChange={onChange} disabled={disabled} />
    </HStack>
  );
}
