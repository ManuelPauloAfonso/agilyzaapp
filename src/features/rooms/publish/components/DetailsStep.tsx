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
import { roomRuleLabels } from '@/features/rooms/format';
import type { RoomRule } from '@/features/rooms/schemas';

import type { PublishFormValues } from '../schemas';
import { ChoiceChips, MultiChips } from './chips';
import { StepHeading } from './StepHeading';

const RULE_OPTIONS = (Object.keys(roomRuleLabels) as RoomRule[]).map((key) => ({
  key,
  label: roomRuleLabels[key],
}));

export function DetailsStep({ form }: { form: UseFormReturn<PublishFormValues> }) {
  const {
    control,
    formState: { errors },
  } = form;

  return (
    <VStack className="gap-6">
      <StepHeading
        title="Detalhes do quarto"
        subtitle="Ajude os estudantes a perceber se o quarto serve para eles."
      />

      <Controller
        control={control}
        name="furnished"
        render={({ field: { onChange, value } }) => (
          <VStack className="gap-3">
            <Text size="sm" className="text-typography-400">
              O quarto é mobilado?
            </Text>
            <ChoiceChips
              options={[
                { key: 'yes', label: 'Mobilado' },
                { key: 'no', label: 'Não mobilado' },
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
              Tem casa de banho privativa?
            </Text>
            <ChoiceChips
              options={[
                { key: 'yes', label: 'WC privativo' },
                { key: 'no', label: 'WC partilhado' },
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
                Andar (0 = rés-do-chão)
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
        name="description"
        render={({ field: { onChange, onBlur, value } }) => {
          const length = (value ?? '').length;
          return (
            <FormControl isInvalid={!!errors.description}>
              <FormControlLabel>
                <FormControlLabelText className="text-typography-400 font-body text-sm">
                  Descrição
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
                  placeholder="Descreva o quarto, a casa e a zona (mínimo 50 caracteres)…"
                  multiline
                  textAlignVertical="top"
                  className="placeholder:text-typography-400"
                />
              </Input>
              <Text
                size="sm"
                className={length >= 50 ? 'text-typography-400' : 'text-typography-500'}
              >
                {length} caracteres · mínimo 50
              </Text>
              <FormControlError>
                <FormControlErrorText>{errors.description?.message}</FormControlErrorText>
              </FormControlError>
            </FormControl>
          );
        }}
      />

      <Controller
        control={control}
        name="rules"
        render={({ field: { onChange, value } }) => (
          <VStack className="gap-3">
            <Text size="sm" className="text-typography-400">
              O que é permitido?
            </Text>
            <MultiChips options={RULE_OPTIONS} values={value ?? []} onChange={onChange} />
            <Text size="sm" className="text-typography-400">
              Selecione apenas o que é permitido no quarto.
            </Text>
          </VStack>
        )}
      />
    </VStack>
  );
}
