import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  DATES_TAKEN_REASON,
  decisionFullBody,
  declineReasonText,
  ROOM_REMOVED_REASON,
  requestFullBody,
  roomRemovedText,
  visitChangedFullBody,
} from './inbox-text';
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
  assert.match(text, /^Ana enviou uma proposta para Quarto no Areeiro\./);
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

test('aceite mostra o dia e a hora da visita, em hora de Lisboa', () => {
  const visitAt = new Date(Date.UTC(2027, 6, 3, 14, 30));
  const text = decisionFullBody({ accepted: true, roomTitle: 'Q', moveInDate, visitAt });
  assert.match(text, /Visita marcada para sábado, 3 de julho, às 15:30\./);
  assert.match(visitChangedFullBody({ roomTitle: 'Q', visitAt }), /sábado, 3 de julho, às 15:30/);
});

test('aceite sem visita (app antiga) não fala da visita', () => {
  const text = decisionFullBody({ accepted: true, roomTitle: 'Q', moveInDate });
  assert.ok(!text.includes('Visita marcada'));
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

test('textos completos em inglês', () => {
  const body = decisionFullBody(
    {
      accepted: false,
      roomTitle: 'Arroios',
      moveInDate: new Date('2027-02-01T12:00:00Z'),
      declineReason: DATES_TAKEN_REASON,
    },
    'en',
  );
  assert.equal(
    body,
    "Your request for Arroios wasn't accepted.\n\nReason: These dates are already booked. You can send a request for another date.",
  );
});

test('quarto retirado: avisa também da visita e traduz o motivo', () => {
  assert.equal(
    roomRemovedText('Arroios', true).body,
    'O senhorio retirou Arroios. A tua proposta fica sem efeito e a visita foi cancelada.',
  );
  assert.ok(!roomRemovedText('Arroios', false).body.includes('visita'));
  assert.equal(declineReasonText(ROOM_REMOVED_REASON, 'en'), 'The landlord removed this room.');
  assert.equal(declineReasonText('Já arrendado', 'en'), 'Já arrendado');
});
