import assert from 'node:assert/strict';
import { test } from 'node:test';

import { inboxAction, toInboxNotification } from './inbox';

test('pedido de reserva abre o pedido', () => {
  assert.deepEqual(inboxAction({ path: '/reserva/b1', type: 'booking_request' }), {
    href: '/reservation/b1',
    label: 'Ver proposta',
  });
  assert.equal(
    inboxAction({ path: '/reserva/b1', type: 'booking_decision' })?.label,
    'Ver resposta',
  );
});

test('sem caminho não há botão', () => {
  assert.equal(inboxAction({ path: '', type: 'booking_request' }), undefined);
});

test('documento incompleto tem valores seguros', () => {
  const n = toInboxNotification('x', { title: 'T', read: 'sim', createdAt: null });
  assert.equal(n.body, '');
  assert.equal(n.read, false);
  assert.equal(n.type, 'other');
  assert.ok(n.createdAt instanceof Date);
});
