import type { CountryCode } from 'libphonenumber-js/max';
import { Check, ChevronDown, Search, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetFlatList,
} from '@/components/ui/actionsheet';
import {
  FormControl,
  FormControlError,
  FormControlErrorText,
  FormControlLabel,
  FormControlLabelText,
} from '@/components/ui/form-control';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Input, InputField, InputIcon, InputSlot } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { t } from '@/i18n';

import {
  type Country,
  countryByCode,
  DEFAULT_COUNTRY,
  formatAsYouType,
  joinPhone,
  searchCountries,
  splitPhone,
} from './phone';

/**
 * Campo de telemóvel com país: bandeira + indicativo à esquerda (abre a lista
 * de países com pesquisa) e o número formatado enquanto se escreve. Emite o
 * valor em E.164 (`+351912345678`) ou vazio; a validação fica no schema
 * (`isValidPhone`).
 */
export function PhoneField({
  label,
  value,
  onChange,
  onBlur,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
}) {
  const [initial] = useState(() => splitPhone(value));
  const [country, setCountry] = useState<CountryCode>(initial.country);
  const [national, setNational] = useState(initial.national);
  const [pickerOpen, setPickerOpen] = useState(false);
  const selected = countryByCode(country);

  const changeNumber = (text: string) => {
    // Colar um número com indicativo ("+44 20…") muda também o país.
    if (text.trim().startsWith('+')) {
      const split = splitPhone(text, country);
      setCountry(split.country);
      setNational(split.national);
      onChange(joinPhone(split.country, split.national));
      return;
    }
    const formatted = formatAsYouType(country, text);
    // Ao apagar, o formatador pode repor o separador: respeita o texto escrito.
    const next = text.length < national.length ? text : formatted;
    setNational(next);
    onChange(joinPhone(country, next));
  };

  const chooseCountry = (next: Country) => {
    setPickerOpen(false);
    setCountry(next.code);
    const digits = national.replace(/[^0-9]/g, '');
    const formatted = formatAsYouType(next.code, digits);
    setNational(formatted);
    onChange(joinPhone(next.code, formatted));
  };

  return (
    <FormControl isInvalid={!!error}>
      <FormControlLabel>
        <FormControlLabelText className="text-typography-400 font-body text-sm">
          {label}
        </FormControlLabelText>
      </FormControlLabel>
      <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
        <InputSlot
          onPress={() => setPickerOpen(true)}
          accessibilityLabel={t('País: {{name}}. Mudar país', { name: selected.name })}
          className="border-outline-100 h-full flex-row items-center gap-1 border-r pr-3 pl-3"
        >
          <Text size="lg">{selected.flag}</Text>
          <Text className="text-typography-900">{selected.dialCode}</Text>
          <Icon as={ChevronDown} size="sm" className="text-typography-500" />
        </InputSlot>
        <InputField
          value={national}
          onChangeText={changeNumber}
          onBlur={onBlur}
          placeholder={country === DEFAULT_COUNTRY ? '912 345 678' : t('Número de telemóvel')}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel"
          className="placeholder:text-typography-400"
        />
      </Input>
      <FormControlError>
        <FormControlErrorText>{error}</FormControlErrorText>
      </FormControlError>

      <CountrySheet
        isOpen={pickerOpen}
        selected={country}
        onClose={() => setPickerOpen(false)}
        onSelect={chooseCountry}
      />
    </FormControl>
  );
}

function CountrySheet({
  isOpen,
  selected,
  onClose,
  onSelect,
}: {
  isOpen: boolean;
  selected: CountryCode;
  onClose: () => void;
  onSelect: (country: Country) => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchCountries(query), [query]);

  const close = () => {
    setQuery('');
    onClose();
  };

  return (
    <Actionsheet isOpen={isOpen} onClose={close} closeOnOverlayClick snapPoints={[85]}>
      <ActionsheetBackdrop />
      <ActionsheetContent style={{ maxHeight: height * 0.85 }}>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <VStack className="w-full gap-3 px-2 pt-2">
          <Text bold size="lg" className="text-typography-900">
            {t('País do telemóvel')}
          </Text>
          <Input size="md" className="bg-background-200 h-12 rounded-2xl px-4">
            <InputIcon as={Search} className="text-typography-500" />
            <InputField
              value={query}
              onChangeText={setQuery}
              placeholder={t('Pesquisar país ou indicativo')}
              autoCorrect={false}
              className="placeholder:text-typography-500"
            />
            {query.length > 0 ? (
              <InputSlot onPress={() => setQuery('')}>
                <Icon as={X} size="sm" className="text-typography-400" />
              </InputSlot>
            ) : null}
          </Input>
        </VStack>
        <ActionsheetFlatList
          data={results}
          keyExtractor={(item: Country) => item.code}
          keyboardShouldPersistTaps="handled"
          className="w-full"
          contentContainerStyle={{ paddingBottom: insets.bottom + 16, paddingTop: 8 }}
          ListEmptyComponent={
            <Text size="sm" className="text-typography-500 px-4 py-6 text-center">
              {t('Nenhum país encontrado.')}
            </Text>
          }
          renderItem={({ item: country }: { item: Country }) => {
            const isSelected = country.code === selected;
            return (
              <Pressable
                onPress={() => {
                  setQuery('');
                  onSelect(country);
                }}
                className="rounded-xl px-4 py-3"
              >
                <HStack className="items-center gap-3">
                  <Text size="xl">{country.flag}</Text>
                  <Text className="text-typography-900 flex-1">{country.name}</Text>
                  <Text className="text-typography-500">{country.dialCode}</Text>
                  {isSelected ? <Icon as={Check} size="md" className="text-primary-600" /> : null}
                </HStack>
              </Pressable>
            );
          }}
        />
      </ActionsheetContent>
    </Actionsheet>
  );
}
