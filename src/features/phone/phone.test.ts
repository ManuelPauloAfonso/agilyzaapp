import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  COUNTRIES,
  flagEmoji,
  formatAsYouType,
  formatPhone,
  isValidPhone,
  joinPhone,
  searchCountries,
  splitPhone,
} from './phone';

test('bandeiras e lista com Portugal primeiro', () => {
  assert.equal(flagEmoji('PT'), '🇵🇹');
  assert.equal(COUNTRIES[0].code, 'PT');
  assert.equal(COUNTRIES[0].dialCode, '+351');
  assert.ok(COUNTRIES.length > 200);
});

test('pesquisa por nome, código e indicativo', () => {
  assert.ok(searchCountries('alemanha').some((c) => c.code === 'DE'));
  assert.ok(searchCountries('brasil').some((c) => c.code === 'BR'));
  assert.ok(searchCountries('+44').some((c) => c.code === 'GB'));
  assert.ok(searchCountries('ao').some((c) => c.code === 'AO'));
  assert.equal(searchCountries('').length, COUNTRIES.length);
});

test('valida números nacionais e internacionais', () => {
  assert.equal(joinPhone('PT', '912 345 678'), '+351912345678');
  assert.ok(isValidPhone(joinPhone('PT', '912345678')));
  assert.ok(isValidPhone(joinPhone('BR', '11 91234-5678')));
  assert.ok(isValidPhone(joinPhone('AO', '923 123 456')));
  assert.equal(isValidPhone(joinPhone('PT', '912')), false);
  assert.equal(isValidPhone(joinPhone('PT', '123456789')), false);
  assert.equal(joinPhone('PT', ''), '');
});

test('formata e separa o valor guardado', () => {
  assert.equal(formatAsYouType('PT', '912345678'), '912 345 678');
  assert.deepEqual(splitPhone('+5511912345678'), { country: 'BR', national: '(11) 91234-5678' });
  assert.deepEqual(splitPhone('+351 912 345 678'), { country: 'PT', national: '912 345 678' });
  assert.deepEqual(splitPhone(''), { country: 'PT', national: '' });
  assert.equal(formatPhone('+351912345678'), '+351 912 345 678');
});
