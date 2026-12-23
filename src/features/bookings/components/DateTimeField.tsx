import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';

import { combineDayAndTime } from '../visit';
import { DateField } from './DateField';

/** Dia e hora. No Android o seletor nativo só escolhe um de cada vez. */
export function DateTimeField({
  value,
  onChange,
}: {
  value: Date;
  onChange: (date: Date) => void;
}) {
  return (
    <VStack className="gap-3">
      <HStack>
        <DateField value={value} onChange={(day) => onChange(combineDayAndTime(day, value))} />
      </HStack>
      <HStack>
        <DateField
          mode="time"
          value={value}
          onChange={(hours) => onChange(combineDayAndTime(value, hours))}
        />
      </HStack>
    </VStack>
  );
}
