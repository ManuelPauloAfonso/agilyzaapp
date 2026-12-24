import assert from 'node:assert/strict';
import { test } from 'node:test';

import { notificationHref } from './routes';

test('data.url com o caminho externo abre a rota interna', () => {
  assert.equal(notificationHref({ url: '/app/chat/abc' }), '/conversations/abc');
  assert.equal(notificationHref({ url: '/app/reserva/b1', type: 'x' }), '/reservation/b1');
});

test('data.url tem prioridade sobre o tipo', () => {
  assert.equal(
    notificationHref({ type: 'message', conversationId: 'old', url: '/app/chat/new' }),
    '/conversations/new',
  );
});

test('aviso para todos abre o texto completo em Notificações', () => {
  assert.equal(
    notificationHref({ type: 'announcement', url: '/notifications?open=a1' }),
    '/notifications?open=a1',
  );
});

test('mensagens antigas sem url usam o tipo', () => {
  assert.equal(notificationHref({ type: 'message', conversationId: 'c' }), '/conversations/c');
  assert.equal(notificationHref({ type: 'booking_request', bookingId: 'b' }), '/requests/b');
  assert.equal(notificationHref({ type: 'booking_decision' }), '/my-bookings');
});

test('sem dados úteis não abre nada', () => {
  assert.equal(notificationHref(undefined), undefined);
  assert.equal(notificationHref({ type: 'message' }), undefined);
  assert.equal(notificationHref({}), undefined);
});
