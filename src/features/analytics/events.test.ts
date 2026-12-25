import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EVENTS, errorCode, screenName } from './events';

test('nomes aceites pelo Google Analytics', () => {
  for (const name of EVENTS) {
    assert.match(name, /^[a-z][a-z_]{0,39}$/);
    assert.doesNotMatch(name, /^(firebase|google|ga)_/);
  }
  assert.equal(new Set(EVENTS).size, EVENTS.length);
});

test('ecrãs sem ids nem grupos', () => {
  assert.equal(screenName(['(tabs)']), 'home');
  assert.equal(screenName(['(tabs)', 'my-rooms']), 'my-rooms');
  assert.equal(screenName(['room', '[id]']), 'room/id');
  assert.equal(screenName(['residents', '[roomId]', 'edit']), 'residents/roomId/edit');
  assert.equal(screenName(['match', 'index']), 'match');
});

test('dos erros só sai o código', () => {
  assert.equal(errorCode({ code: 'permission-denied', message: 'ana@x.pt' }), 'permission-denied');
  assert.equal(errorCode({ code: 'auth/wrong-password' }), 'auth/wrong-password');
  assert.equal(errorCode({ code: 'ana@x.pt falhou' }), 'other');
  assert.equal(errorCode(new Error('ana@x.pt')), 'other');
  assert.equal(errorCode(null), 'other');
});
