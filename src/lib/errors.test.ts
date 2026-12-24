import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isFinalError } from './errors';

test('só tira os skeletons quando não vale a pena tentar de novo', () => {
  assert.equal(isFinalError({ code: 'permission-denied' }), true);
  assert.equal(isFinalError({ code: 'not-found' }), true);
  assert.equal(
    isFinalError(Object.assign(new Error('Demasiados pedidos.'), { final: true })),
    true,
  );
  assert.equal(isFinalError({ code: 'unavailable' }), false);
  assert.equal(isFinalError(new Error('x')), false);
  assert.equal(isFinalError(null), false);
});
