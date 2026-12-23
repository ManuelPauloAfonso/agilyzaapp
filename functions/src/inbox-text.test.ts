import assert from 'node:assert/strict';
import { test } from 'node:test';

import { decisionFullBody, requestFullBody } from './inbox-text';
import { buildMessage, inboxEntry } from './push-message';

const moveInDate = new Date(Date.UTC(2027, 0, 15, 12));

test('pedido novo inclui datas e a mensagem completa', () => {
  const message = 'Olá! '.repeat(60).trim();
  const text = requestFullBody({
    studentName: 'Ana',
    roomTitle: 'Quarto no Areeiro',
    moveInDate,
    durationMonths: 6,
    message,
  });
  assert.match(text, /^Ana enviou o perfil para Quarto no Areeiro\./);
  assert.match(text, /por 6 meses\./);
  assert.ok(text.includes(message));
});

test('pedido sem mensagem não mostra a linha da mensagem', () => {
  const text = requestFullBody({
    studentName: 'Ana',
    roomTitle: 'Q',
    moveInDate,
    durationMonths: 1,
    message: '  ',
  });
  assert.ok(!text.includes('Mensagem'));
  assert.match(text, /por 1 mês\./);
});

test('recusa inclui o motivo; aceite não', () => {
  assert.match(
    decisionFullBody({
      accepted: false,
      roomTitle: 'Q',
      moveInDate,
      declineReason: 'Já arrendado',
    }),
    /Motivo: Já arrendado$/,
  );
  assert.ok(!decisionFullBody({ accepted: true, roomTitle: 'Q', moveInDate }).includes('Motivo'));
});

test('a push é cortada mas a notificação guardada fica completa', () => {
  const fullBody = 'x'.repeat(500);
  const push = {
    title: 'T',
    body: fullBody,
    fullBody,
    path: '/reserva/1',
    data: { type: 'booking_request' },
  };
  assert.equal(buildMessage(push).notification.body.length, 180);
  const entry = inboxEntry(push);
  assert.equal(entry.body, fullBody);
  assert.equal(entry.type, 'booking_request');
  assert.equal(entry.read, false);
});
