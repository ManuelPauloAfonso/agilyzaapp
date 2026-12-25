import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { setLanguage } from '@/i18n';
import {
  countryCodeOf,
  countryLabel,
  locationLabel,
  storedCountry,
  studentTypeFor,
} from './country';

afterEach(() => setLanguage('pt'));

test('reconhece o país guardado, com ou sem acentos e em inglês', () => {
  assert.equal(countryCodeOf('Brasil'), 'BR');
  assert.equal(countryCodeOf(' mocambique '), 'MZ');
  assert.equal(countryCodeOf('Germany'), 'DE');
  assert.equal(countryCodeOf('Terra do Nunca'), undefined);
  assert.equal(countryCodeOf(undefined), undefined);
  assert.equal(storedCountry('ao'), 'Angola');
});

test('mostra na língua da app; o escrito à mão fica igual', () => {
  assert.equal(locationLabel('Lisboa', 'Portugal'), 'Lisboa, Portugal');
  assert.equal(locationLabel('', 'Brasil'), 'Brasil');
  assert.equal(locationLabel('Évora', undefined), 'Évora');
  setLanguage('en');
  assert.equal(countryLabel('Alemanha'), 'Germany');
  assert.equal(countryLabel('Terra do Nunca'), 'Terra do Nunca');
});

test('tipo de estudante para as regras e versões antigas', () => {
  assert.equal(studentTypeFor('Portugal'), 'national');
  assert.equal(studentTypeFor('Angola'), 'international');
});
