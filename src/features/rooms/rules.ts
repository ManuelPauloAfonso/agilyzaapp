/**
 * Regras da casa. As predefinidas guardam-se pela chave (ex.: `no_smoking`); as
 * escritas pelo senhorio guardam-se como texto, na mesma lista `rooms.rules`.
 */

export const roomRulePresets = {
  no_smoking: 'Não fumar',
  smoking: 'Pode fumar',
  no_pets: 'Sem animais',
  pets: 'Aceita animais',
  no_visits: 'Sem visitas',
  visits: 'Aceita visitas',
  couples: 'Aceita casais',
  no_parties: 'Sem festas',
  quiet_hours: 'Silêncio após as 22h',
  clean_common: 'Limpar os espaços comuns',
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

export const isRulePreset = (rule: string): rule is RoomRulePreset =>
  (PRESET_KEYS as string[]).includes(rule);

/** Texto a mostrar: o nome da predefinida ou o que o senhorio escreveu. */
export const roomRuleLabel = (rule: string): string =>
  isRulePreset(rule) ? roomRulePresets[rule] : rule;

export const customRules = (rules: string[]): string[] => rules.filter((r) => !isRulePreset(r));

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
