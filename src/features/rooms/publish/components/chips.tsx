import { cn } from '@gluestack-ui/nativewind-utils/cn';

import { HStack } from '@/components/ui/hstack';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

export type ChipOption<T extends string> = { key: T; label: string };

/** Escolha única em chips (ex.: Sim/Não, regras). */
export function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <HStack className="flex-wrap gap-2">
      {options.map((option) => {
        const active = option.key === value;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            className={cn(
              'rounded-2xl border px-4 py-3',
              active ? 'border-primary-500 bg-primary-50' : 'border-outline-200 bg-background-0',
            )}
          >
            <Text
              size="sm"
              className={active ? 'text-primary-600 font-body-medium' : 'text-typography-500'}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </HStack>
  );
}

/** Escolha múltipla em chips (ex.: regras da casa). */
export function MultiChips<T extends string>({
  options,
  values,
  onChange,
}: {
  options: ChipOption<T>[];
  values: T[];
  onChange: (values: T[]) => void;
}) {
  const toggle = (key: T) => {
    onChange(values.includes(key) ? values.filter((v) => v !== key) : [...values, key]);
  };

  return (
    <HStack className="flex-wrap gap-2">
      {options.map((option) => {
        const active = values.includes(option.key);
        return (
          <Pressable
            key={option.key}
            onPress={() => toggle(option.key)}
            className={cn(
              'rounded-2xl border px-4 py-3',
              active ? 'border-primary-500 bg-primary-50' : 'border-outline-200 bg-background-0',
            )}
          >
            <Text
              size="sm"
              className={active ? 'text-primary-600 font-body-medium' : 'text-typography-500'}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </HStack>
  );
}
