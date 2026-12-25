import type { CountryCode } from 'libphonenumber-js/max';
import { ChevronDown, LocateFixed } from 'lucide-react-native';
import { useState } from 'react';
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from '@/components/ui/button';
import {
  FormControl,
  FormControlError,
  FormControlErrorText,
  FormControlLabel,
  FormControlLabelText,
} from '@/components/ui/form-control';
import { Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { CountrySheet } from '@/features/phone/PhoneField';
import { flagEmoji } from '@/features/phone/phone';
import { getRoomLocation } from '@/features/rooms/publish/device-location';
import { t } from '@/i18n';

import { countryCodeOf, countryLabel, storedCountry } from './country';
import { showLocationError } from './location-dialogs';

export type CurrentLocation = { country: string; city: string };

/**
 * Onde o estudante está agora: país (da lista) e cidade, à mão ou com a
 * localização do telemóvel. Só se guardam a cidade e o país, nunca as coordenadas.
 */
export function CurrentLocationFields({
  value,
  onChange,
  errors,
}: {
  value: CurrentLocation;
  onChange: (value: CurrentLocation) => void;
  errors?: { country?: string; city?: string };
}) {
  const [locating, setLocating] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const code = countryCodeOf(value.country);

  const locate = async () => {
    setLocating(true);
    try {
      const result = await getRoomLocation();
      const country = result.ok && result.countryCode ? storedCountry(result.countryCode) : null;
      if (!result.ok) showLocationError(result.reason);
      else if (!country) showLocationError('unavailable');
      // Sem cidade fica vazia: a anterior pode ser de outro país.
      else onChange({ country, city: result.city ?? '' });
    } finally {
      setLocating(false);
    }
  };

  return (
    <VStack className="gap-6">
      <Button
        variant="outline"
        onPress={() => void locate()}
        disabled={locating}
        className="h-12 rounded-2xl"
      >
        {locating ? <ButtonSpinner /> : <ButtonIcon as={LocateFixed} />}
        <ButtonText>{t('Usar a minha localização')}</ButtonText>
      </Button>

      <FormControl isInvalid={!!errors?.country}>
        <FormControlLabel>
          <FormControlLabelText className="text-typography-400 font-body text-sm">
            {t('País onde está')}
          </FormControlLabelText>
        </FormControlLabel>
        <Pressable
          onPress={() => setPickerOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={
            value.country
              ? t('País: {{name}}. Mudar país', { name: countryLabel(value.country) })
              : t('Escolher país')
          }
          className="border-outline-100 bg-background-0 h-14 flex-row items-center gap-3 rounded-lg border px-3"
        >
          {code ? <Text size="lg">{flagEmoji(code)}</Text> : null}
          <Text
            className={value.country ? 'text-typography-900 flex-1' : 'text-typography-400 flex-1'}
            numberOfLines={1}
          >
            {countryLabel(value.country) || t('Escolher país')}
          </Text>
          <Icon as={ChevronDown} size="sm" className="text-typography-500" />
        </Pressable>
        <FormControlError>
          <FormControlErrorText>{errors?.country}</FormControlErrorText>
        </FormControlError>
      </FormControl>

      <FormControl isInvalid={!!errors?.city}>
        <FormControlLabel>
          <FormControlLabelText className="text-typography-400 font-body text-sm">
            {t('Cidade onde está')}
          </FormControlLabelText>
        </FormControlLabel>
        <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
          <InputField
            value={value.city}
            onChangeText={(city) => onChange({ ...value, city })}
            placeholder={t('ex: Lisboa')}
            accessibilityLabel={t('Cidade onde está')}
            autoCapitalize="words"
            maxLength={80}
            returnKeyType="done"
            className="placeholder:text-typography-400"
          />
        </Input>
        <FormControlError>
          <FormControlErrorText>{errors?.city}</FormControlErrorText>
        </FormControlError>
      </FormControl>

      <CountrySheet
        isOpen={pickerOpen}
        title={t('País onde está')}
        showDialCode={false}
        selected={code as CountryCode | undefined}
        onClose={() => setPickerOpen(false)}
        onSelect={(country) => {
          setPickerOpen(false);
          onChange({ ...value, country: storedCountry(country.code) ?? country.name });
        }}
      />
    </VStack>
  );
}
