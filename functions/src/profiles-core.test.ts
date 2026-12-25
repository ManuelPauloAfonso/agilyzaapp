import assert from 'node:assert/strict';
import { test } from 'node:test';

import { publicProfile } from './profiles-core';

test('o perfil de outra pessoa nunca leva contactos, NIF nem campos por prever', () => {
  const secret = { email: 'a@x.pt', phone: '912345678', nif: '123456789', lang: 'pt', novo: 1 };
  assert.deepEqual(
    publicProfile({
      ...secret,
      accountType: 'student',
      name: 'Ana',
      course: 'Direito',
      city: null,
    }),
    { accountType: 'student', name: 'Ana', course: 'Direito' },
  );
  assert.deepEqual(
    publicProfile({ ...secret, accountType: 'landlord', name: 'Rui', companyName: 'X, Lda' }),
    { accountType: 'landlord', name: 'Rui', companyName: 'X, Lda' },
  );
});
