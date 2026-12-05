import { CalendarDays } from 'lucide-react-native';
import React from 'react';

import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';

const toISODate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export function DateField({ value, onChange }: { value: Date; onChange: (date: Date) => void }) {
  return (
    <HStack className="border-outline-100 bg-background-0 h-14 flex-1 items-center gap-2 rounded-lg border px-4">
      <Icon as={CalendarDays} size="sm" className="text-typography-400" />
      {React.createElement('input', {
        type: 'date',
        value: toISODate(value),
        min: toISODate(new Date()),
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(new Date(e.target.value)),
        className: 'flex-1 bg-transparent text-typography-700',
        style: { border: 'none', outline: 'none', fontFamily: 'inherit', fontSize: 16 },
      })}
    </HStack>
  );
}
