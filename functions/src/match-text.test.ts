import assert from 'node:assert/strict';
import { test } from 'node:test';

import { interestPush, invitePush, matchPush } from './match-text';
import { buildMessage, inboxEntry } from './push-message';

test('os avisos do match dizem quem e qual o quarto', () => {
  assert.equal(interestPush('Ana', 'Quarto A').body, 'Ana tem interesse em Quarto A.');
  assert.match(invitePush('Rui', 'Quarto A').fullBody, /^Rui acha que combinas com Quarto A\./);
  assert.match(matchPush('', 'Quarto A').body, /^A outra pessoa também tem interesse/);
});

test('o aviso de interesse abre os estudantes do quarto', () => {
  const push = {
    ...interestPush('Ana', 'Quarto A'),
    path: '/match/q1',
    data: { type: 'match_interest', roomId: 'q1' },
  };
  assert.equal(buildMessage(push).data.url, '/app/match/q1');
  assert.equal(inboxEntry(push).type, 'match_interest');
});

test('notificações do match em inglês', () => {
  assert.equal(interestPush('', 'Arroios', 'en').body, 'A student is interested in Arroios.');
  assert.equal(matchPush('Rui', 'Arroios', 'en').title, "It's a match!");
});
