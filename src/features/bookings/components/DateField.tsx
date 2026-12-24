import DateTimePicker from '@react-native-community/datetimepicker';
import { CalendarDays, Clock } from 'lucide-react-native';
import { useState } from 'react';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { locale } from '@/i18n';

export function DateField({
  value,
  onChange,
  mode = 'date',
}: {
  value: Date;
  onChange: (date: Date) => void;
  mode?: 'date' | 'time';
}) {
  const [show, setShow] = useState(false);
  const isTime = mode === 'time';

  return (
    <>
      <Pressable
        onPress={() => setShow(true)}
        className="border-outline-100 bg-background-0 h-14 flex-1 flex-row items-center rounded-lg border px-4"
      >
        <HStack className="items-center gap-2">
          <Icon as={isTime ? Clock : CalendarDays} size="sm" className="text-typography-400" />
          <Text className="text-typography-700">
            {isTime
              ? value.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })
              : value.toLocaleDateString(locale())}
          </Text>
        </HStack>
      </Pressable>
      {show && (
        <DateTimePicker
          value={value}
          mode={mode}
          display="default"
          is24Hour
          minimumDate={isTime ? undefined : new Date()}
          onValueChange={(_event, date) => {
            setShow(false);
            onChange(date);
          }}
          onDismiss={() => setShow(false)}
        />
      )}
    </>
  );
}
