import assert from 'node:assert/strict';
import { test } from 'node:test';

import { appLink, appPath, authActionLink } from './config';
import { buildMessage } from './push-message';

test('links dos emails apontam para agilyza.pt/app', () => {
  assert.equal(appLink('/reserva/b1'), 'https://agilyza.pt/app/reserva/b1');
  assert.equal(appLink('chat/c1'), 'https://agilyza.pt/app/chat/c1');
  assert.equal(appLink('/mensagens'), 'https://agilyza.pt/app/mensagens');
  assert.equal(appPath('/chat/c1'), '/app/chat/c1');
});

test('link de ação do Firebase passa a abrir a app', () => {
  const link = authActionLink(
    'https://agyliza-app.firebaseapp.com/__/auth/action?mode=verifyEmail&oobCode=AB_c-1&apiKey=KEY&lang=en&continueUrl=https%3A%2F%2Fx',
  );
  const url = new URL(link);
  assert.equal(url.origin + url.pathname, 'https://agilyza.pt/app/auth/acao');
  assert.equal(url.searchParams.get('mode'), 'verifyEmail');
  assert.equal(url.searchParams.get('oobCode'), 'AB_c-1');
  // apiKey fica para a página do site poder passar para o Firebase sem a app.
  assert.equal(url.searchParams.get('apiKey'), 'KEY');
  assert.equal(url.searchParams.get('lang'), 'pt-PT');
  assert.equal(url.searchParams.get('continueUrl'), null);
});

test('push leva data.url com o caminho da app', () => {
  const message = buildMessage({
    title: 'Nova mensagem de Ana',
    body: 'x'.repeat(300),
    path: '/chat/room1_uid2',
    data: { type: 'message', conversationId: 'room1_uid2' },
  });
  assert.deepEqual(message.data, {
    type: 'message',
    conversationId: 'room1_uid2',
    url: '/app/chat/room1_uid2',
  });
  assert.equal(message.notification.body.length, 180);
  assert.equal(message.apns.payload.aps.sound, 'default');
});
