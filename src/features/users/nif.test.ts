import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isCompanyNif, isValidPortugueseNif } from './nif';

test('confirma o dígito de controlo do NIF', () => {
  for (const nif of ['504499777', '500697256', '123456789']) {
    assert.equal(isValidPortugueseNif(nif), true, nif);
  }
  for (const nif of ['504499778', '111111111', '000000000', '50449977', '']) {
    assert.equal(isValidPortugueseNif(nif), false, nif);
  }
});

test('só procura o nome de empresas', () => {
  assert.equal(isCompanyNif('504499777'), true);
  assert.equal(isCompanyNif('123456789'), false);
});
