import {
  AsYouType,
  type CountryCode,
  getCountries,
  getCountryCallingCode,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
} from 'libphonenumber-js/max';

import { getLanguage } from '@/i18n';

import { COUNTRY_NAMES } from './country-names';
import { COUNTRY_NAMES_EN } from './country-names.en';

/**
 * Telemóveis nacionais e internacionais com o libphonenumber-js (metadados
 * completos: valida os prefixos e o comprimento de cada país). O valor
 * guardado é sempre E.164 (`+351912345678`).
 */

export type Country = { code: CountryCode; name: string; dialCode: string; flag: string };

export const DEFAULT_COUNTRY: CountryCode = 'PT';

/** Bandeira em emoji a partir do código ISO (letras indicadoras regionais). */
export function flagEmoji(code: string): string {
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

const toCountry = (code: CountryCode): Country => ({
  code,
  name: (getLanguage() === 'en' ? COUNTRY_NAMES_EN : COUNTRY_NAMES)[code] ?? code,
  dialCode: `+${getCountryCallingCode(code)}`,
  flag: flagEmoji(code),
});

/** Portugal primeiro, depois por ordem alfabética. */
export const COUNTRIES: Country[] = getCountries()
  .map(toCountry)
  .sort((a, b) =>
    a.code === DEFAULT_COUNTRY
      ? -1
      : b.code === DEFAULT_COUNTRY
        ? 1
        : a.name.localeCompare(b.name, getLanguage()),
  );

export const countryByCode = (code: CountryCode): Country => toCountry(code);

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

/** Pesquisa por nome ("alem" → Alemanha), código ISO ou indicativo ("+44", "44"). */
export function searchCountries(query: string, countries: Country[] = COUNTRIES): Country[] {
  const q = normalize(query);
  if (!q) return countries;
  const digits = q.replace(/[^0-9]/g, '');
  return countries.filter(
    (c) =>
      normalize(c.name).includes(q) ||
      c.code.toLowerCase() === q ||
      (digits.length > 0 && c.dialCode.slice(1).startsWith(digits)),
  );
}

/** País e número nacional a partir do valor guardado (vazio → país por defeito). */
export function splitPhone(
  value: string | null | undefined,
  fallback: CountryCode = DEFAULT_COUNTRY,
): { country: CountryCode; national: string } {
  const parsed = value ? parsePhoneNumberFromString(value) : undefined;
  if (parsed?.country) {
    return { country: parsed.country, national: parsed.formatNational() };
  }
  if (value && parsed) {
    // Indicativo partilhado sem país definido (ex.: +1 ainda incompleto).
    return { country: fallback, national: parsed.nationalNumber };
  }
  return { country: fallback, national: '' };
}

/** Formata enquanto se escreve, no formato do país ("912345678" → "912 345 678"). */
export function formatAsYouType(country: CountryCode, national: string): string {
  return new AsYouType(country).input(national);
}

/**
 * Valor a guardar: E.164 quando o número se percebe; vazio sem dígitos.
 * Um número incompleto fica como `+351912` para a validação o recusar.
 */
export function joinPhone(country: CountryCode, national: string): string {
  const digits = national.replace(/[^0-9]/g, '');
  if (!digits) return '';
  const parsed = parsePhoneNumberFromString(national, country);
  return parsed ? parsed.number : `+${getCountryCallingCode(country)}${digits}`;
}

/** Número válido para o país (prefixos e comprimento). */
export const isValidPhone = (value: string): boolean => isValidPhoneNumber(value);

/** Para mostrar: "+351 912 345 678". */
export function formatPhone(value: string): string {
  return parsePhoneNumberFromString(value)?.formatInternational() ?? value;
}
