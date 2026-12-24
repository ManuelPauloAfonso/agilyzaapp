import { en } from './en';

/**
 * Línguas da app: português e inglês. O texto escrito no código é o português;
 * `t` devolve a tradução de `en.ts` quando a app está em inglês. A língua é a do
 * telemóvel (`setup.ts`) e não muda com a app aberta: o iOS reinicia-a.
 */
export type Language = 'pt' | 'en';

let language: Language = 'pt';

export const setLanguage = (next: Language) => {
  language = next;
};

export const getLanguage = (): Language => language;

/** Português só para telemóveis em português; todos os outros veem inglês. */
export const pickLanguage = (languageCode: string | null | undefined): Language =>
  languageCode === 'pt' ? 'pt' : 'en';

/** Locale para datas e números (`Intl`). Em inglês, o dia vem antes do mês. */
export const locale = (): string => (language === 'pt' ? 'pt-PT' : 'en-GB');

/** Traduz um texto. Os dados vão em `{{nome}}`: `t('Olá, {{name}}', { name })`. */
export function t(text: string, vars?: Record<string, string | number>): string {
  const translated = language === 'en' ? (en[text] ?? text) : text;
  if (!vars) return translated;
  return translated.replace(/\{\{(\w+)\}\}/g, (match, name) => String(vars[name] ?? match));
}
