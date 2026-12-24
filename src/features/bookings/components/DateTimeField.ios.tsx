import DateTimePicker from '@react-native-community/datetimepicker';
import { HStack } from '@/components/ui/hstack';
import { locale } from '@/i18n';

/** Dia e hora com o seletor compacto do iOS (abre o calendário e a hora ao tocar). */
export function DateTimeField({
  value,
  onChange,
}: {
  value: Date;
  onChange: (date: Date) => void;
}) {
  return (
    <HStack className="border-outline-100 bg-background-0 h-14 items-center justify-center rounded-lg border">
      <DateTimePicker
        value={value}
        mode="datetime"
        display="compact"
        locale={locale()}
        minuteInterval={5}
        minimumDate={new Date()}
        accentColor="#E30A14"
        themeVariant="light"
        onValueChange={(_event, date) => onChange(date)}
      />
    </HStack>
  );
}
