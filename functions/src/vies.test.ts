import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isCompanyNif, readVies } from './vies';

test('só consulta NIF de empresas com o dígito de controlo certo', () => {
  assert.equal(isCompanyNif('504499777'), true);
  assert.equal(isCompanyNif('500697256'), true);
  assert.equal(isCompanyNif('504499778'), false);
  // Pessoa singular: válido, mas não se consulta.
  assert.equal(isCompanyNif('123456789'), false);
  assert.equal(isCompanyNif('50449977'), false);
});

test('lê a resposta do VIES', () => {
  assert.deepEqual(readVies({ valid: true, name: 'GALP  ENERGIA\nSGPS S A' }), {
    status: 'found',
    name: 'GALP ENERGIA SGPS S A',
  });
  assert.deepEqual(readVies({ valid: false, name: '' }), { status: 'not_found' });
  assert.deepEqual(readVies({ valid: true, name: '---' }), { status: 'unknown' });
  assert.deepEqual(readVies({ actionSucceed: false, errorWrappers: [] }), { status: 'unknown' });
  assert.deepEqual(readVies(null), { status: 'unknown' });
});
