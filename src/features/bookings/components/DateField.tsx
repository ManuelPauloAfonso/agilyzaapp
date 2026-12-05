import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { CalendarDays } from 'lucide-react-native';
import { useState } from 'react';

import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

export function DateField({ value, onChange }: { value: Date; onChange: (date: Date) => void }) {
  const [show, setShow] = useState(false);

  const handleChange = (event: DateTimePickerEvent, date?: Date) => {
    setShow(false);
    if (event.type === 'set' && date) {
      onChange(date);
    }
  };

  return (
    <>
      <Pressable
        onPress={() => setShow(true)}
        className="border-outline-100 bg-background-0 h-14 flex-1 flex-row items-center rounded-lg border px-4"
      >
        <HStack className="items-center gap-2">
          <Icon as={CalendarDays} size="sm" className="text-typography-400" />
          <Text className="text-typography-700">{value.toLocaleDateString('pt-PT')}</Text>
        </HStack>
      </Pressable>
      {show && (
        <DateTimePicker
          value={value}
          mode="date"
          display="default"
          minimumDate={new Date()}
          onChange={handleChange}
        />
      )}
    </>
  );
}
