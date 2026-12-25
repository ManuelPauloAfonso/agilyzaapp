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
import { HobbiesField } from '@/features/hobbies/components/HobbiesField';
import { ChoiceChips } from '@/features/rooms/publish/components/chips';
import { t } from '@/i18n';

import {
  type Gender,
  genderLabels,
  OCCUPATION_MAX_LENGTH,
  occupationPresets,
  type ResidentDraft,
  type ResidentErrors,
} from '../residents';

const GENDERS = (Object.keys(genderLabels) as Gender[]).map((key) => ({
  key,
  label: genderLabels[key],
}));
const OCCUPATIONS = Object.entries(occupationPresets).map(([key, label]) => ({
  key,
  label: label as string,
}));
const STUDENT_OCCUPATIONS = OCCUPATIONS.filter(
  ({ key }) => key === 'student' || key === 'working_student',
);

const isWorker = (occupation: string) => occupation === 'worker' || occupation === 'retired';

/**
 * Campos de um residente anónimo: usados pelo senhorio e pelo próprio estudante.
 * `student` esconde o que já vem da conta (curso) e as ocupações que não se aplicam.
 */
export function ResidentForm({
  draft,
  onChange,
  errors,
  student = false,
}: {
  draft: ResidentDraft;
  onChange: (patch: Partial<ResidentDraft>) => void;
  errors: ResidentErrors;
  student?: boolean;
}) {
  return (
    <>
      <VStack className="gap-3">
        <Text size="sm" className="text-typography-400">
          {t('Género')}
        </Text>
        <ChoiceChips<Gender | ''>
          options={GENDERS}
          value={draft.gender ?? ''}
          onChange={(value) => onChange({ gender: value === draft.gender ? null : value || null })}
        />
      </VStack>

      <FormControl isInvalid={!!errors.age}>
        <FormControlLabel>
          <FormControlLabelText className="text-typography-400 font-body text-sm">
            {t('Idade')}
          </FormControlLabelText>
        </FormControlLabel>
        <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
          <InputField
            value={draft.age}
            onChangeText={(text) => onChange({ age: text.replace(/\D/g, '').slice(0, 2) })}
            placeholder={t('ex: 22')}
            accessibilityLabel={t('Idade')}
            keyboardType="number-pad"
            className="placeholder:text-typography-400"
          />
        </Input>
        <FormControlError>
          <FormControlErrorText>{errors.age}</FormControlErrorText>
        </FormControlError>
      </FormControl>

      <VStack className="gap-3">
        <Text size="sm" className="text-typography-400">
          {t('Ocupação')}
        </Text>
        <ChoiceChips
          options={student ? STUDENT_OCCUPATIONS : OCCUPATIONS}
          value={draft.occupation}
          onChange={(value) =>
            onChange({ occupation: value === draft.occupation && !student ? '' : value })
          }
        />
      </VStack>

      {student ? null : (
        <FormControl isInvalid={!!errors.detail}>
          <FormControlLabel>
            <FormControlLabelText className="text-typography-400 font-body text-sm">
              {isWorker(draft.occupation) ? t('Profissão') : t('Curso ou área de formação')}
            </FormControlLabelText>
          </FormControlLabel>
          <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
            <InputField
              value={draft.detail}
              onChangeText={(detail) => onChange({ detail })}
              placeholder={isWorker(draft.occupation) ? t('ex: Enfermeira') : t('ex: Economia')}
              maxLength={OCCUPATION_MAX_LENGTH}
              className="placeholder:text-typography-400"
            />
          </Input>
          <FormControlError>
            <FormControlErrorText>{errors.detail}</FormControlErrorText>
          </FormControlError>
        </FormControl>
      )}

      <FormControl isInvalid={!!errors.hobbies}>
        <HobbiesField
          values={draft.hobbies}
          onChange={(hobbies) => onChange({ hobbies, hobbyText: '' })}
          text={draft.hobbyText}
          onChangeText={(hobbyText) => onChange({ hobbyText })}
        />
        <FormControlError>
          <FormControlErrorText>{errors.hobbies}</FormControlErrorText>
        </FormControlError>
      </FormControl>
    </>
  );
}
