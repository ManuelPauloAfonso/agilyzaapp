import { COUNTRY_NAMES } from '@/features/phone/country-names';
import { COUNTRY_NAMES_EN } from '@/features/phone/country-names.en';
import { getLanguage } from '@/i18n';

/**
 * País onde o estudante está, em `users.country`. Guarda-se o nome em português
 * (é o que os perfis antigos têm, escrito à mão) e traduz-se ao mostrar.
 */

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const CODES = new Map(
  [COUNTRY_NAMES_EN, COUNTRY_NAMES].flatMap((names) =>
    Object.entries(names).map(([code, name]) => [normalize(name), code] as const),
  ),
);

/** Código ISO de um país guardado; `undefined` se foi escrito de outra forma. */
export const countryCodeOf = (country: string | undefined): string | undefined =>
  country ? CODES.get(normalize(country)) : undefined;

/** Nome a guardar para um código ISO. */
export const storedCountry = (code: string): string | undefined =>
  COUNTRY_NAMES[code.toUpperCase()];

/** Nome a mostrar, na língua da app; o que não se reconhece fica como foi escrito. */
export function countryLabel(country: string | undefined): string {
  const code = countryCodeOf(country);
  const names = getLanguage() === 'en' ? COUNTRY_NAMES_EN : COUNTRY_NAMES;
  return (code && names[code]) || country?.trim() || '';
}

/** "Lisboa, Portugal", só com o que se sabe. */
export const locationLabel = (city: string | undefined, country: string | undefined): string =>
  [city?.trim(), countryLabel(country)].filter(Boolean).join(', ');

/**
 * As regras e as versões antigas da app ainda exigem `studentType`. Já não se
 * mostra nem se pergunta: sai do país em que a pessoa está ao criar a conta.
 */
export const studentTypeFor = (country: string | undefined): 'national' | 'international' =>
  countryCodeOf(country) === 'PT' ? 'national' : 'international';
