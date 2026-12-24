import { DoorOpen, Home, User, Users } from 'lucide-react-native';
import type React from 'react';
import { Controller, type UseFormReturn, useWatch } from 'react-hook-form';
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
import { SelectableCard } from '@/features/auth/components/selectable-card';
import { DateField } from '@/features/bookings/components/DateField';
import type { RoomType } from '@/features/rooms/schemas';
import { t } from '@/i18n';

import type { PublishFormValues } from '../schemas';
import { ChoiceChips } from './chips';
import { StepHeading } from './StepHeading';

const ROOM_TYPES: {
  key: RoomType;
  icon: React.ElementType;
  title: string;
  subtitle: string;
}[] = [
  { key: 'single', icon: User, title: t('Individual'), subtitle: t('Um quarto para uma pessoa') },
  { key: 'double', icon: Users, title: t('Duplo'), subtitle: t('Um quarto para duas pessoas') },
  { key: 'studio', icon: DoorOpen, title: t('Estúdio'), subtitle: t('Espaço independente') },
  { key: 't1', icon: Home, title: 'T1', subtitle: t('Apartamento de um quarto') },
];

export function InfoStep({ form }: { form: UseFormReturn<PublishFormValues> }) {
  const {
    control,
    setValue,
    formState: { errors },
  } = form;

  const roomType = useWatch({ control, name: 'roomType' });

  return (
    <VStack className="gap-6">
      <StepHeading
        title={t('Informação do anúncio')}
        subtitle={t('Estes dados aparecem nos cartões e na pesquisa.')}
      />

      <Controller
        control={control}
        name="title"
        render={({ field: { onChange, onBlur, value } }) => (
          <FormControl isInvalid={!!errors.title}>
            <FormControlLabel>
              <FormControlLabelText className="text-typography-400 font-body text-sm">
                {t('Título do anúncio')}
              </FormControlLabelText>
            </FormControlLabel>
            <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
              <InputField
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder={t('ex: Quarto mobilado perto da universidade')}
                returnKeyType="next"
                className="placeholder:text-typography-400"
              />
            </Input>
            <FormControlError>
              <FormControlErrorText>{errors.title?.message}</FormControlErrorText>
            </FormControlError>
          </FormControl>
        )}
      />

      <VStack className="gap-3">
        <Text size="sm" className="text-typography-400">
          {t('Tipo de quarto')}
        </Text>
        {ROOM_TYPES.map((option) => (
          <SelectableCard
            key={option.key}
            selected={roomType === option.key}
            onPress={() =>
              setValue('roomType', option.key, { shouldValidate: true, shouldDirty: true })
            }
            icon={option.icon}
            title={option.title}
            subtitle={option.subtitle}
          />
        ))}
        {errors.roomType ? (
          <Text size="sm" className="text-error-600">
            {errors.roomType.message}
          </Text>
        ) : null}
      </VStack>

      <Controller
        control={control}
        name="pricePerMonth"
        render={({ field: { onChange, onBlur, value } }) => (
          <FormControl isInvalid={!!errors.pricePerMonth}>
            <FormControlLabel>
              <FormControlLabelText className="text-typography-400 font-body text-sm">
                {t('Preço por mês (€)')}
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
                placeholder={t('ex: 350')}
                keyboardType="number-pad"
                returnKeyType="next"
                className="placeholder:text-typography-400"
              />
            </Input>
            <FormControlError>
              <FormControlErrorText>{errors.pricePerMonth?.message}</FormControlErrorText>
            </FormControlError>
          </FormControl>
        )}
      />

      <Controller
        control={control}
        name="billsIncluded"
        render={({ field: { onChange, value } }) => (
          <VStack className="gap-3">
            <Text size="sm" className="text-typography-400">
              {t('Despesas incluídas no preço?')}
            </Text>
            <ChoiceChips
              options={[
                { key: 'yes', label: t('Sim, incluídas') },
                { key: 'no', label: t('Não, à parte') },
              ]}
              value={value ? 'yes' : 'no'}
              onChange={(next) => onChange(next === 'yes')}
            />
          </VStack>
        )}
      />

      <Controller
        control={control}
        name="availableFrom"
        render={({ field }) => (
          <VStack className="gap-2">
            <Text size="sm" className="text-typography-400">
              {t('Disponível a partir de')}
            </Text>
            <DateField value={field.value} onChange={field.onChange} />
            {errors.availableFrom ? (
              <Text size="sm" className="text-error-600">
                {errors.availableFrom.message}
              </Text>
            ) : null}
          </VStack>
        )}
      />
    </VStack>
  );
}
