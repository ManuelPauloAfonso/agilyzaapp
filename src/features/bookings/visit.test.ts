import assert from 'node:assert/strict';
import { test } from 'node:test';

import { combineDayAndTime, defaultVisitDate, formatVisit, isValidVisitDate } from './visit';

test('mostra o dia da semana, a data e a hora', () => {
  assert.equal(formatVisit(new Date(2026, 11, 26, 9, 5)), 'sábado, 26 de dezembro, às 09:05');
});

test('sugere amanhã às 15:00, também no fim do mês e do ano', () => {
  assert.deepEqual(defaultVisitDate(new Date(2026, 11, 31, 23, 50)), new Date(2027, 0, 1, 15, 0));
});

test('junta o dia escolhido com a hora escolhida', () => {
  assert.deepEqual(
    combineDayAndTime(new Date(2027, 0, 8, 1, 2), new Date(2026, 5, 1, 18, 30)),
    new Date(2027, 0, 8, 18, 30),
  );
});

test('só aceita visitas no futuro', () => {
  const now = new Date(2026, 11, 23, 12, 0);
  assert.equal(isValidVisitDate(new Date(2026, 11, 23, 11, 59), now), false);
  assert.equal(isValidVisitDate(new Date(2026, 11, 23, 12, 1), now), true);
  assert.equal(isValidVisitDate(new Date(Number.NaN), now), false);
});
