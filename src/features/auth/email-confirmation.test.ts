import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isGmail, needsEmailConfirmation, resendWaitSeconds } from './email-confirmation';

const account = (emailVerified: boolean, ...providers: string[]) => ({
  emailVerified,
  providerData: providers.map((providerId) => ({ providerId })),
});

test('só bloqueia contas com palavra-passe por confirmar', () => {
  assert.equal(needsEmailConfirmation(null), false);
  assert.equal(needsEmailConfirmation(account(false, 'password')), true);
  assert.equal(needsEmailConfirmation(account(true, 'password')), false);
  assert.equal(needsEmailConfirmation(account(false, 'apple.com')), false);
  assert.equal(needsEmailConfirmation(account(true, 'password', 'google.com')), false);
});

test('reconhece endereços Gmail', () => {
  assert.equal(isGmail('Ana@Gmail.com'), true);
  assert.equal(isGmail('ana@googlemail.com'), true);
  assert.equal(isGmail('ana@icloud.com'), false);
  assert.equal(isGmail('ana@gmail.com.pt'), false);
  assert.equal(isGmail(null), false);
});

test('espera 60 segundos entre envios', () => {
  assert.equal(resendWaitSeconds(null, 1000), 0);
  assert.equal(resendWaitSeconds(1000, 1000), 60);
  assert.equal(resendWaitSeconds(1000, 60_500), 1);
  assert.equal(resendWaitSeconds(1000, 61_000), 0);
  // Relógio do telemóvel acertado para trás: nunca espera mais de 60 s.
  assert.equal(resendWaitSeconds(500_000, 1000), 60);
});
