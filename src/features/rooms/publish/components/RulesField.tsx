import { Plus } from 'lucide-react-native';
import type { UseFormReturn } from 'react-hook-form';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import {
  addCustomRule,
  CUSTOM_RULE_MAX_LENGTH,
  customRules,
  MAX_CUSTOM_RULES,
  type RoomRulePreset,
  roomRulePresets,
  toggleRule,
} from '@/features/rooms/rules';

import type { PublishFormValues } from '../schemas';
import { MultiChips } from './chips';

const PRESETS = (Object.keys(roomRulePresets) as RoomRulePreset[]).map((key) => ({
  key: key as string,
  label: roomRulePresets[key],
}));

/** Regras da casa: escolher das predefinidas ou escrever outra. */
export function RulesField({ form }: { form: UseFormReturn<PublishFormValues> }) {
  const rules = form.watch('rules') ?? [];
  // No formulário (e não em estado local) para "Continuar" a juntar também.
  const text = form.watch('ruleDraft') ?? '';
  const custom = customRules(rules);
  const full = custom.length >= MAX_CUSTOM_RULES;
  const canAdd = text.trim().length > 0;

  const setRules = (next: string[]) => form.setValue('rules', next, { shouldDirty: true });

  const add = () => {
    if (!canAdd) return;
    setRules(addCustomRule(rules, text));
    form.setValue('ruleDraft', '');
  };

  return (
    <VStack className="gap-3">
      <Text size="sm" className="text-typography-400">
        Regras da casa
      </Text>
      <MultiChips
        // As escritas aparecem como chips selecionados; tocar tira-as.
        options={[...PRESETS, ...custom.map((rule) => ({ key: rule, label: rule }))]}
        values={rules}
        onToggle={(rule) => setRules(toggleRule(rules, rule))}
      />

      {full ? null : (
        <HStack className="items-center gap-2">
          <Input size="md" className="border-outline-100 bg-background-0 h-14 flex-1 rounded-lg">
            <InputField
              value={text}
              onChangeText={(value) => form.setValue('ruleDraft', value)}
              onSubmitEditing={add}
              placeholder="Escreva outra regra"
              accessibilityLabel="Escrever outra regra da casa"
              maxLength={CUSTOM_RULE_MAX_LENGTH}
              returnKeyType="done"
              submitBehavior="submit"
              className="placeholder:text-typography-400"
            />
          </Input>
          <Pressable
            onPress={add}
            disabled={!canAdd}
            accessibilityRole="button"
            accessibilityLabel="Adicionar regra"
            className="border-primary-500 bg-primary-50 h-14 w-14 items-center justify-center rounded-lg border disabled:opacity-40"
          >
            <Icon as={Plus} size="md" className="text-primary-600" />
          </Pressable>
        </HStack>
      )}

      <Text size="sm" className="text-typography-400">
        {full
          ? `Já escreveu ${MAX_CUSTOM_RULES} regras. Toque numa para a tirar.`
          : 'Escolha as que se aplicam. Se faltar alguma, escreva-a.'}
      </Text>
    </VStack>
  );
}
