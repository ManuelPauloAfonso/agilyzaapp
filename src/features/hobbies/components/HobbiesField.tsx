import { Plus } from 'lucide-react-native';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { MultiChips } from '@/features/rooms/publish/components/chips';
import { t } from '@/i18n';

import {
  addHobby,
  HOBBY_MAX_LENGTH,
  hobbyPresets,
  isHobbyPreset,
  MAX_HOBBIES,
  toggleHobby,
} from '../hobbies';

const PRESETS = Object.entries(hobbyPresets).map(([key, label]) => ({
  key,
  label: label as string,
}));

/**
 * Hobbies predefinidos ou escritos. O texto por juntar vem de fora, para o
 * formulário o poder juntar também ao guardar.
 */
export function HobbiesField({
  values,
  onChange,
  text,
  onChangeText,
  hint,
}: {
  values: string[];
  onChange: (values: string[]) => void;
  text: string;
  onChangeText: (text: string) => void;
  hint?: string;
}) {
  const custom = values.filter((hobby) => !isHobbyPreset(hobby));
  const full = values.length >= MAX_HOBBIES;
  const next = addHobby(values, text);
  const canAdd = next !== values;

  const add = () => {
    if (!canAdd) return;
    onChange(next);
    onChangeText('');
  };

  return (
    <VStack className="gap-3">
      <Text size="sm" className="text-typography-400">
        {t('Hobbies')}
      </Text>
      <MultiChips
        // Os escritos aparecem como chips selecionados; tocar tira-os.
        options={[...PRESETS, ...custom.map((hobby) => ({ key: hobby, label: hobby }))]}
        values={values}
        onToggle={(hobby) => onChange(toggleHobby(values, hobby))}
      />
      {full ? null : (
        <HStack className="items-center gap-2">
          <Input size="md" className="border-outline-100 bg-background-0 h-14 flex-1 rounded-lg">
            <InputField
              value={text}
              onChangeText={onChangeText}
              onSubmitEditing={add}
              placeholder={t('Escreva outro hobby')}
              accessibilityLabel={t('Escreva outro hobby')}
              maxLength={HOBBY_MAX_LENGTH}
              returnKeyType="done"
              submitBehavior="submit"
              className="placeholder:text-typography-400"
            />
          </Input>
          <Pressable
            onPress={add}
            disabled={!canAdd}
            accessibilityRole="button"
            accessibilityLabel={t('Adicionar hobby')}
            className="border-primary-500 bg-primary-50 h-14 w-14 items-center justify-center rounded-lg border disabled:opacity-40"
          >
            <Icon as={Plus} size="md" className="text-primary-600" />
          </Pressable>
        </HStack>
      )}
      <Text size="sm" className="text-typography-400">
        {full
          ? t('Já escolheu {{MAX_HOBBIES}} hobbies. Toque num para o tirar.', { MAX_HOBBIES })
          : (hint ?? t('Pode escolher até {{MAX_HOBBIES}}.', { MAX_HOBBIES }))}
      </Text>
    </VStack>
  );
}
