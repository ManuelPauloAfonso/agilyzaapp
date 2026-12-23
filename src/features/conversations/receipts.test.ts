import assert from 'node:assert/strict';
import { test } from 'node:test';

import { messageReceipts } from './receipts';

const at = (minute: number) => new Date(2026, 11, 23, 12, minute);
const msg = (id: string, senderId: string, minute: number, type: 'text' | 'system' = 'text') => ({
  id,
  senderId,
  type,
  createdAt: at(minute),
});
// Da mais recente para a mais antiga, como no chat.
const messages = [
  msg('s', 'eu', 6, 'system'),
  msg('c', 'eu', 5),
  msg('b', 'outro', 4),
  msg('a', 'eu', 3),
];

test('sem leitura, só a última mensagem minha fica "Enviada"', () => {
  assert.deepEqual([...messageReceipts(messages, 'eu', undefined)], [['c', 'sent']]);
});

test('leitura parcial: "Lida" na última vista e "Enviada" na mais recente', () => {
  const receipts = messageReceipts(messages, 'eu', at(4));
  assert.equal(receipts.get('a'), 'read');
  assert.equal(receipts.get('c'), 'sent');
});

test('tudo lido: um só recibo, e nunca nas mensagens do outro ou do sistema', () => {
  assert.deepEqual([...messageReceipts(messages, 'eu', at(10))], [['c', 'read']]);
});

test('conversa sem mensagens minhas não tem recibos', () => {
  assert.equal(messageReceipts([msg('b', 'outro', 4)], 'eu', at(10)).size, 0);
});
