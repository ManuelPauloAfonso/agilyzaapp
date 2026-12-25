import { Controller, type UseFormReturn } from 'react-hook-form';
import {
  FormControl,
  FormControlError,
  FormControlErrorText,
  FormControlLabel,
  FormControlLabelText,
} from '@/components/ui/form-control';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { MAX_HOUSE_ROOMS } from '@/features/rooms/schemas';
import { t } from '@/i18n';

import type { PublishFormValues } from '../schemas';
import { ChoiceChips } from './chips';
import { RulesField } from './RulesField';
import { StepHeading } from './StepHeading';

const HOUSE_ROOMS = Array.from({ length: MAX_HOUSE_ROOMS }, (_, i) => ({
  key: String(i + 1),
  label: i + 1 === MAX_HOUSE_ROOMS ? t('6 ou mais') : String(i + 1),
}));

export function DetailsStep({ form }: { form: UseFormReturn<PublishFormValues> }) {
  const {
    control,
    formState: { errors },
  } = form;

  return (
    <VStack className="gap-6">
      <StepHeading
        title={t('Detalhes do quarto')}
        subtitle={t('Ajude os estudantes a perceber se o quarto serve para eles.')}
      />

      <Controller
        control={control}
        name="furnished"
        render={({ field: { onChange, value } }) => (
          <VStack className="gap-3">
            <Text size="sm" className="text-typography-400">
              {t('O quarto é mobilado?')}
            </Text>
            <ChoiceChips
              options={[
                { key: 'yes', label: t('Mobilado') },
                { key: 'no', label: t('Não mobilado') },
              ]}
              value={value ? 'yes' : 'no'}
              onChange={(next) => onChange(next === 'yes')}
            />
          </VStack>
        )}
      />

      <Controller
        control={control}
        name="privateBathroom"
        render={({ field: { onChange, value } }) => (
          <VStack className="gap-3">
            <Text size="sm" className="text-typography-400">
              {t('Tem casa de banho privativa?')}
            </Text>
            <ChoiceChips
              options={[
                { key: 'yes', label: t('WC privativo') },
                { key: 'no', label: t('WC partilhado') },
              ]}
              value={value ? 'yes' : 'no'}
              onChange={(next) => onChange(next === 'yes')}
            />
          </VStack>
        )}
      />

      <Controller
        control={control}
        name="floor"
        render={({ field: { onChange, onBlur, value } }) => (
          <FormControl isInvalid={!!errors.floor}>
            <FormControlLabel>
              <FormControlLabelText className="text-typography-400 font-body text-sm">
                {t('Andar (0 = rés-do-chão)')}
              </FormControlLabelText>
            </FormControlLabel>
            <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
              <InputField
                value={String(value ?? '')}
                onChangeText={(text) => {
                  const digits = text.replace(/[^\d]/g, '');
                  onChange(digits === '' ? '' : Number(digits));
                }}
                onBlur={onBlur}
                placeholder="0"
                keyboardType="number-pad"
                returnKeyType="next"
                className="placeholder:text-typography-400"
              />
            </Input>
            <FormControlError>
              <FormControlErrorText>{errors.floor?.message}</FormControlErrorText>
            </FormControlError>
          </FormControl>
        )}
      />

      <Controller
        control={control}
        name="houseRooms"
        render={({ field: { onChange, value } }) => (
          <FormControl isInvalid={!!errors.houseRooms}>
            <VStack className="gap-3">
              <Text size="sm" className="text-typography-400">
                {t('Quantos quartos tem a casa?')}
              </Text>
              <ChoiceChips
                options={HOUSE_ROOMS}
                value={value ? String(value) : ''}
                onChange={(next) => onChange(Number(next))}
              />
              <Text size="sm" className="text-typography-500">
                {t('Com 2 ou mais, pode mostrar no anúncio quem já lá vive.')}
              </Text>
            </VStack>
            <FormControlError>
              <FormControlErrorText>{errors.houseRooms?.message}</FormControlErrorText>
            </FormControlError>
          </FormControl>
        )}
      />

      <Controller
        control={control}
        name="description"
        render={({ field: { onChange, onBlur, value } }) => {
          const length = (value ?? '').length;
          return (
            <FormControl isInvalid={!!errors.description}>
              <FormControlLabel>
                <FormControlLabelText className="text-typography-400 font-body text-sm">
                  {t('Descrição')}
                </FormControlLabelText>
              </FormControlLabel>
              <Input
                size="md"
                className="border-outline-100 bg-background-0 h-32 items-start rounded-lg py-3"
              >
                <InputField
                  value={value ?? ''}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder={t('Descreva o quarto, a casa e a zona (mínimo 50 caracteres)…')}
                  multiline
                  textAlignVertical="top"
                  className="placeholder:text-typography-400"
                />
              </Input>
              <Text
                size="sm"
                className={length >= 50 ? 'text-typography-400' : 'text-typography-500'}
              >
                {t('{{length}} caracteres · mínimo 50', { length })}
              </Text>
              <FormControlError>
                <FormControlErrorText>{errors.description?.message}</FormControlErrorText>
              </FormControlError>
            </FormControl>
          );
        }}
      />

      <RulesField form={form} />
    </VStack>
  );
}
