import { Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { type UseFormReturn, useWatch } from 'react-hook-form';
import { dialog } from '@/components/dialog';
import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import {
  FormControl,
  FormControlError,
  FormControlErrorText,
  FormControlLabel,
  FormControlLabelText,
} from '@/components/ui/form-control';
import { HStack } from '@/components/ui/hstack';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import { HobbiesField } from '@/features/hobbies/components/HobbiesField';
import { addHobby } from '@/features/hobbies/hobbies';
import { ResidentCard } from '@/features/rooms/components/ResidentsSheet';
import {
  draftToResident,
  emptyResidentDraft,
  type Gender,
  genderLabels,
  isOccupationPreset,
  MAX_RESIDENTS,
  OCCUPATION_MAX_LENGTH,
  occupationPresets,
  type Resident,
  type ResidentDraft,
  type ResidentErrors,
  residentToDraft,
} from '@/features/rooms/residents';
import { t } from '@/i18n';

import type { PublishFormValues } from '../schemas';
import { ChoiceChips } from './chips';

const GENDERS = (Object.keys(genderLabels) as Gender[]).map((key) => ({
  key,
  label: genderLabels[key],
}));
const OCCUPATIONS = Object.entries(occupationPresets).map(([key, label]) => ({
  key,
  label: label as string,
}));

function ErrorText({ message }: { message?: string }) {
  return (
    <FormControl isInvalid={!!message}>
      <FormControlError>
        <FormControlErrorText>{message}</FormControlErrorText>
      </FormControlError>
    </FormControl>
  );
}

function ResidentEditor({
  draft,
  onChange,
  onSave,
  onCancel,
}: {
  draft: ResidentDraft;
  onChange: (draft: ResidentDraft) => void;
  onSave: (resident: Resident) => void;
  onCancel: () => void;
}) {
  const [errors, setErrors] = useState<ResidentErrors>({});
  const set = (patch: Partial<ResidentDraft>) => {
    setErrors({});
    onChange({ ...draft, ...patch });
  };
  const customOccupation = isOccupationPreset(draft.occupation) ? '' : draft.occupation;

  const save = () => {
    // Hobby escrito mas sem carregar em "+": junta-o para não se perder.
    const result = draftToResident({
      ...draft,
      hobbies: addHobby(draft.hobbies, draft.hobbyText),
    });
    if (result.errors) setErrors(result.errors);
    else onSave(result.resident);
  };

  return (
    <SectionCard>
      <Text bold className="text-typography-900">
        {draft.index === null ? t('Novo morador') : t('Editar morador')}
      </Text>
      <Text size="sm" className="text-typography-500">
        {t('O perfil é anónimo: não escreva nomes nem contactos. Preencha só o que souber.')}
      </Text>

      <Text size="sm" className="text-typography-400">
        {t('Género')}
      </Text>
      <ChoiceChips<Gender | ''>
        options={GENDERS}
        value={draft.gender ?? ''}
        onChange={(value) => set({ gender: value === draft.gender ? null : value || null })}
      />

      <FormControl isInvalid={!!errors.age}>
        <FormControlLabel>
          <FormControlLabelText className="text-typography-400 font-body text-sm">
            {t('Idade')}
          </FormControlLabelText>
        </FormControlLabel>
        <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
          <InputField
            value={draft.age}
            onChangeText={(text) => set({ age: text.replace(/\D/g, '').slice(0, 2) })}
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

      <Text size="sm" className="text-typography-400">
        {t('Ocupação')}
      </Text>
      <ChoiceChips
        options={OCCUPATIONS}
        value={draft.occupation}
        onChange={(value) => set({ occupation: value === draft.occupation ? '' : value })}
      />
      <FormControl isInvalid={!!errors.occupation}>
        <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
          <InputField
            value={customOccupation}
            onChangeText={(occupation) => set({ occupation })}
            placeholder={t('Ou escreva, ex: Enfermeira')}
            accessibilityLabel={t('Outra ocupação')}
            maxLength={OCCUPATION_MAX_LENGTH}
            className="placeholder:text-typography-400"
          />
        </Input>
        <FormControlError>
          <FormControlErrorText>{errors.occupation}</FormControlErrorText>
        </FormControlError>
      </FormControl>

      <HobbiesField
        values={draft.hobbies}
        onChange={(hobbies) => set({ hobbies, hobbyText: '' })}
        text={draft.hobbyText}
        onChangeText={(hobbyText) => set({ hobbyText })}
      />
      <ErrorText message={errors.hobbies} />

      <ToggleRow
        label={t('Esta pessoa autorizou mostrar estes dados')}
        description={t('Ficam visíveis no anúncio para qualquer pessoa.')}
        value={draft.consent}
        onChange={(consent) => set({ consent })}
      />
      <ErrorText message={errors.empty ?? errors.consent} />

      <Button onPress={save} className="h-12 rounded-2xl">
        <ButtonText>{t('Guardar morador')}</ButtonText>
      </Button>
      <Pressable onPress={onCancel} accessibilityRole="button" className="self-center py-1">
        <Text size="sm" className="text-primary-600 font-body-medium">
          {t('Cancelar')}
        </Text>
      </Pressable>
    </SectionCard>
  );
}

/** Quem já vive na casa: adicionar, editar e remover perfis anónimos. */
export function ResidentsField({ form }: { form: UseFormReturn<PublishFormValues> }) {
  const residents = useWatch({ control: form.control, name: 'residents' }) ?? [];
  const draft = useWatch({ control: form.control, name: 'residentDraft' });

  const setDraft = (next: ResidentDraft | undefined) => form.setValue('residentDraft', next);
  const setResidents = (next: Resident[]) =>
    form.setValue('residents', next, { shouldDirty: true });

  const save = (resident: Resident) => {
    const index = draft?.index ?? null;
    setResidents(
      index === null
        ? [...residents, resident]
        : residents.map((r, i) => (i === index ? resident : r)),
    );
    setDraft(undefined);
  };

  const remove = async (index: number) => {
    const r = await dialog.confirm({
      icon: Trash2,
      title: t('Remover morador?'),
      message: t('Deixa de aparecer no anúncio quando guardar as alterações.'),
      confirmLabel: t('Remover'),
      destructive: true,
    });
    if (r.ok) setResidents(form.getValues('residents').filter((_, i) => i !== index));
  };

  const editor = draft ? (
    <ResidentEditor
      draft={draft}
      onChange={setDraft}
      onSave={save}
      onCancel={() => setDraft(undefined)}
    />
  ) : null;

  return (
    <VStack className="gap-3">
      <Text size="sm" className="text-typography-400">
        {t('Quem já vive na casa (opcional)')}
      </Text>
      {residents.map((resident, index) =>
        draft?.index === index ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: os moradores são anónimos, sem id
          <VStack key={index}>{editor}</VStack>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: os moradores são anónimos, sem id
          <ResidentCard key={index} resident={resident}>
            {draft ? null : (
              <HStack className="gap-6">
                <Pressable
                  onPress={() => setDraft(residentToDraft(resident, index))}
                  accessibilityRole="button"
                  className="py-1"
                >
                  <Text className="text-primary-600 font-body-medium">{t('Editar')}</Text>
                </Pressable>
                <Pressable
                  onPress={() => void remove(index)}
                  accessibilityRole="button"
                  className="py-1"
                >
                  <Text className="text-error-600 font-body-medium">{t('Remover')}</Text>
                </Pressable>
              </HStack>
            )}
          </ResidentCard>
        ),
      )}
      {draft?.index === null ? editor : null}
      {draft || residents.length >= MAX_RESIDENTS ? null : (
        <Button
          variant="outline"
          onPress={() => setDraft(emptyResidentDraft())}
          className="h-12 rounded-2xl"
        >
          <ButtonIcon as={Plus} />
          <ButtonText>{t('Adicionar morador')}</ButtonText>
        </Button>
      )}
      <Text size="sm" className="text-typography-400">
        {t('Os estudantes veem o que têm em comum com quem já lá vive.')}
      </Text>
    </VStack>
  );
}
