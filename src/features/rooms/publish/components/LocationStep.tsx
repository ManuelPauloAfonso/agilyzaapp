import { MapPin } from 'lucide-react-native';
import { Controller, type UseFormReturn } from 'react-hook-form';
import {
  FormControl,
  FormControlError,
  FormControlErrorText,
  FormControlLabel,
  FormControlLabelText,
} from '@/components/ui/form-control';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { t } from '@/i18n';

import { cityCenter } from '../cities';
import type { PublishFormValues } from '../schemas';
import { StepHeading } from './StepHeading';

export function LocationStep({
  form,
  locating,
  gpsSet,
  onUseLocation,
}: {
  form: UseFormReturn<PublishFormValues>;
  locating: boolean;
  gpsSet: boolean;
  onUseLocation: () => void;
}) {
  const {
    control,
    setValue,
    formState: { errors },
  } = form;

  return (
    <VStack className="gap-6">
      <StepHeading
        title={t('Localização')}
        subtitle={t('Indique a cidade e a zona. A morada exata nunca é mostrada.')}
      />

      <Controller
        control={control}
        name="city"
        render={({ field: { onChange, onBlur, value } }) => (
          <FormControl isInvalid={!!errors.city}>
            <FormControlLabel>
              <FormControlLabelText className="text-typography-400 font-body text-sm">
                {t('Cidade')}
              </FormControlLabelText>
            </FormControlLabel>
            <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
              <InputField
                value={value}
                onChangeText={(text) => {
                  onChange(text);
                  if (!gpsSet) setValue('approxLocation', cityCenter(text));
                }}
                onBlur={onBlur}
                placeholder={t('ex: Lisboa')}
                autoCapitalize="words"
                returnKeyType="next"
                className="placeholder:text-typography-400"
              />
            </Input>
            <FormControlError>
              <FormControlErrorText>{errors.city?.message}</FormControlErrorText>
            </FormControlError>
          </FormControl>
        )}
      />

      <Controller
        control={control}
        name="area"
        render={({ field: { onChange, onBlur, value } }) => (
          <FormControl isInvalid={!!errors.area}>
            <FormControlLabel>
              <FormControlLabelText className="text-typography-400 font-body text-sm">
                {t('Zona / freguesia')}
              </FormControlLabelText>
            </FormControlLabel>
            <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
              <InputField
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder={t('ex: Areeiro')}
                autoCapitalize="words"
                returnKeyType="done"
                className="placeholder:text-typography-400"
              />
            </Input>
            <FormControlError>
              <FormControlErrorText>{errors.area?.message}</FormControlErrorText>
            </FormControlError>
          </FormControl>
        )}
      />

      <Pressable
        onPress={onUseLocation}
        disabled={locating}
        className="border-outline-200 bg-background-0 h-14 flex-row items-center justify-center gap-2 rounded-2xl border"
      >
        {locating ? (
          <Spinner color="#E30A14" />
        ) : (
          <Icon as={MapPin} size="md" className="text-primary-600" />
        )}
        <Text className="text-typography-700 font-body-medium">
          {locating ? t('A obter localização…') : t('Usar a minha localização')}
        </Text>
      </Pressable>

      <HStack className="bg-background-50 items-start gap-2 rounded-xl p-4">
        <Icon as={MapPin} size="sm" className="text-typography-400 mt-0.5" />
        <Text size="sm" className="text-typography-500 flex-1">
          {gpsSet
            ? t('Localização adicionada com precisão de ~100 m. A morada exata nunca é mostrada.')
            : t('Sem localização do dispositivo, o anúncio fica marcado no centro da cidade.')}
        </Text>
      </HStack>
    </VStack>
  );
}
