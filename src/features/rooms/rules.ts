/**
 * Regras da casa, mostradas em dois grupos: "Proibições" e "Outras condições"
 * (o que é permitido ou pedido). As predefinidas guardam-se pela chave (ex.: `no_smoking`); as
 * escritas pelo senhorio guardam-se como texto, na mesma lista `rooms.rules`.
 */

import { t } from '@/i18n';

export const roomRulePresets = {
  no_smoking: t('Não fumar'),
  smoking: t('Pode fumar'),
  no_pets: t('Sem animais'),
  pets: t('Aceita animais'),
  no_visits: t('Sem visitas'),
  visits: t('Aceita visitas'),
  couples: t('Aceita casais'),
  no_parties: t('Sem festas'),
  quiet_hours: t('Sem barulho após as 22h'),
  clean_common: t('Limpar os espaços comuns'),
} as const;

export type RoomRulePreset = keyof typeof roomRulePresets;

/** Pares que se contradizem: escolher um tira o outro. */
const OPPOSITES: Partial<Record<RoomRulePreset, RoomRulePreset>> = {
  smoking: 'no_smoking',
  no_smoking: 'smoking',
  pets: 'no_pets',
  no_pets: 'pets',
  visits: 'no_visits',
  no_visits: 'visits',
};

export const CUSTOM_RULE_MAX_LENGTH = 60;
export const MAX_CUSTOM_RULES = 10;

const PRESET_KEYS = Object.keys(roomRulePresets) as RoomRulePreset[];

const CONDITIONS: RoomRulePreset[] = ['smoking', 'pets', 'visits', 'couples', 'clean_common'];

export const conditionPresets = PRESET_KEYS.filter((key) => CONDITIONS.includes(key));
export const prohibitionPresets = PRESET_KEYS.filter((key) => !CONDITIONS.includes(key));

export const isRulePreset = (rule: string): rule is RoomRulePreset =>
  (PRESET_KEYS as string[]).includes(rule);

/** Texto a mostrar: o nome da predefinida ou o que o senhorio escreveu. */
export const roomRuleLabel = (rule: string): string =>
  isRulePreset(rule) ? roomRulePresets[rule] : rule;

export const customRules = (rules: string[]): string[] => rules.filter((r) => !isRulePreset(r));

/** Separa as regras pelos dois grupos; as escritas à mão contam como proibições. */
export function groupRules(rules: string[]): { prohibitions: string[]; conditions: string[] } {
  const isCondition = (rule: string) => (conditionPresets as string[]).includes(rule);
  return {
    prohibitions: rules.filter((rule) => !isCondition(rule)),
    conditions: rules.filter(isCondition),
  };
}

/** Seleciona ou tira uma regra. */
export function toggleRule(rules: string[], rule: string): string[] {
  if (rules.includes(rule)) return rules.filter((r) => r !== rule);
  const opposite = isRulePreset(rule) ? OPPOSITES[rule] : undefined;
  return [...rules.filter((r) => r !== opposite), rule];
}

/**
 * Junta uma regra escrita à mão. Se for igual a uma predefinida, seleciona-a;
 * vazia, repetida ou acima do limite não muda nada.
 */
export function addCustomRule(rules: string[], text: string): string[] {
  const rule = text.trim().replace(/\s+/g, ' ').slice(0, CUSTOM_RULE_MAX_LENGTH).trim();
  if (!rule) return rules;

  const same = (label: string) => label.toLowerCase() === rule.toLowerCase();
  if (rules.some((r) => same(roomRuleLabel(r)))) return rules;

  const preset = PRESET_KEYS.find((key) => same(roomRulePresets[key]));
  if (preset) return toggleRule(rules, preset);

  if (customRules(rules).length >= MAX_CUSTOM_RULES) return rules;
  return [...rules, rule];
}
