import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  combineDayAndTime,
  defaultVisitDate,
  formatVisit,
  freeVisitDate,
  isValidVisitDate,
  visitAtSameTime,
} from './visit';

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

test('não deixa duas visitas no mesmo dia e hora', () => {
  const at = (hour: number, minute = 0) => new Date(2026, 11, 26, hour, minute);
  const bookings = [
    { id: 'a', status: 'accepted', visitAt: at(15) },
    { id: 'b', status: 'cancelled', visitAt: at(17) },
    { id: 'c', status: 'pending' },
  ];
  assert.equal(visitAtSameTime(bookings, 'c', at(15))?.id, 'a');
  // A própria visita, outra hora e uma proposta cancelada não contam.
  assert.equal(visitAtSameTime(bookings, 'a', at(15)), undefined);
  assert.equal(visitAtSameTime(bookings, 'c', at(15, 5)), undefined);
  assert.equal(visitAtSameTime(bookings, 'c', at(17)), undefined);
  assert.deepEqual(freeVisitDate(bookings, new Date(2026, 11, 25, 10)), at(16));
});
