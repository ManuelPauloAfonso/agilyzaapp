import { Plus } from 'lucide-react-native';
import { type UseFormReturn, useWatch } from 'react-hook-form';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import {
  addCustomRule,
  CUSTOM_RULE_MAX_LENGTH,
  conditionPresets,
  customRules,
  MAX_CUSTOM_RULES,
  prohibitionPresets,
  type RoomRulePreset,
  roomRulePresets,
  toggleRule,
} from '@/features/rooms/rules';
import { t } from '@/i18n';

import type { PublishFormValues } from '../schemas';
import { MultiChips } from './chips';

const toOptions = (keys: RoomRulePreset[]) =>
  keys.map((key) => ({ key: key as string, label: roomRulePresets[key] }));

const PROHIBITIONS = toOptions(prohibitionPresets);
const CONDITIONS = toOptions(conditionPresets);

/** Proibições (predefinidas ou escritas) e outras condições da casa. */
export function RulesField({ form }: { form: UseFormReturn<PublishFormValues> }) {
  // `useWatch` e não `form.watch`: com o React Compiler, `form.watch` num
  // componente filho fica em cache e a lista não se atualiza.
  const rules = useWatch({ control: form.control, name: 'rules' }) ?? [];
  // No formulário (e não em estado local) para "Continuar" a juntar também.
  const text = useWatch({ control: form.control, name: 'ruleDraft' }) ?? '';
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
        {t('Proibições')}
      </Text>
      <MultiChips
        // As escritas aparecem como chips selecionados; tocar tira-as.
        options={[...PROHIBITIONS, ...custom.map((rule) => ({ key: rule, label: rule }))]}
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
              placeholder={t('Escreva outra proibição')}
              accessibilityLabel={t('Escrever outra proibição')}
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
            accessibilityLabel={t('Adicionar proibição')}
            className="border-primary-500 bg-primary-50 h-14 w-14 items-center justify-center rounded-lg border disabled:opacity-40"
          >
            <Icon as={Plus} size="md" className="text-primary-600" />
          </Pressable>
        </HStack>
      )}

      <Text size="sm" className="text-typography-400">
        {full
          ? t('Já escreveu {{MAX_CUSTOM_RULES}} proibições. Toque numa para a tirar.', {
              MAX_CUSTOM_RULES,
            })
          : t('Pode escolher várias. Se faltar alguma, escreva-a e toque em +.')}
      </Text>

      <Text size="sm" className="text-typography-400 mt-3">
        {t('Outras condições')}
      </Text>
      <MultiChips
        options={CONDITIONS}
        values={rules}
        onToggle={(rule) => setRules(toggleRule(rules, rule))}
      />
    </VStack>
  );
}
