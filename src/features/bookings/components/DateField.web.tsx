import { CalendarDays, Clock } from 'lucide-react-native';
import React from 'react';

import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';

const pad = (n: number) => String(n).padStart(2, '0');
const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function DateField({
  value,
  onChange,
  mode = 'date',
}: {
  value: Date;
  onChange: (date: Date) => void;
  mode?: 'date' | 'time';
}) {
  const isTime = mode === 'time';
  return (
    <HStack className="border-outline-100 bg-background-0 h-14 flex-1 items-center gap-2 rounded-lg border px-4">
      <Icon as={isTime ? Clock : CalendarDays} size="sm" className="text-typography-400" />
      {React.createElement('input', {
        type: mode,
        value: isTime ? toTime(value) : toISODate(value),
        min: isTime ? undefined : toISODate(new Date()),
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
          // Campo limpo: mantém o valor anterior.
          if (!e.target.value) return;
          onChange(
            new Date(isTime ? `${toISODate(value)}T${e.target.value}` : `${e.target.value}T12:00`),
          );
        },
        className: 'flex-1 bg-transparent text-typography-700',
        style: { border: 'none', outline: 'none', fontFamily: 'inherit', fontSize: 16 },
      })}
    </HStack>
  );
}
