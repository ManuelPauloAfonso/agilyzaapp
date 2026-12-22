import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  addMonths,
  bookingPeriod,
  conflictingPeriod,
  overlaps,
  suggestMoveInDate,
  upcomingPeriods,
} from './periods';

const d = (iso: string) => new Date(`${iso}T00:00:00`);
const iso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

describe('períodos', () => {
  test('addMonths não salta de mês', () => {
    assert.equal(iso(addMonths(d('2027-01-31'), 1)), '2027-02-28');
    assert.equal(iso(addMonths(d('2027-02-01'), 6)), '2027-08-01');
    assert.equal(iso(addMonths(d('2027-10-15'), 3)), '2028-01-15');
  });

  test('o fim não conta: sair a 1 e outro entrar a 1 não choca', () => {
    const a = bookingPeriod(d('2027-02-01'), 3); // fev–abr, sai a 1 mai
    assert.ok(!overlaps(a, bookingPeriod(d('2027-05-01'), 1)));
    assert.ok(overlaps(a, bookingPeriod(d('2027-04-30'), 1)));
    assert.ok(overlaps(a, bookingPeriod(d('2027-01-15'), 1)));
  });

  test('conflictingPeriod devolve o período que choca', () => {
    const reserved = [bookingPeriod(d('2027-02-01'), 3), bookingPeriod(d('2027-09-01'), 9)];
    assert.equal(conflictingPeriod(bookingPeriod(d('2027-06-01'), 1), reserved), undefined);
    assert.equal(conflictingPeriod(bookingPeriod(d('2027-08-15'), 1), reserved), reserved[1]);
  });
});

describe('sugestão de data', () => {
  const reserved = [bookingPeriod(d('2027-02-01'), 3), bookingPeriod(d('2027-06-01'), 6)];

  test('data livre fica igual', () => {
    assert.equal(iso(suggestMoveInDate(d('2027-01-01'), 1, reserved)), '2027-01-01');
  });

  test('data ocupada passa para o fim da reserva', () => {
    assert.equal(iso(suggestMoveInDate(d('2027-03-10'), 1, reserved)), '2027-05-01');
  });

  test('se não couber no intervalo, salta também a reserva seguinte', () => {
    // 1 mai + 3 meses choca com jun–nov → só a partir de 1 dez.
    assert.equal(iso(suggestMoveInDate(d('2027-03-10'), 3, reserved)), '2027-12-01');
  });

  test('sem reservas devolve a própria data', () => {
    assert.equal(iso(suggestMoveInDate(d('2027-03-10'), 12, [])), '2027-03-10');
  });
});

test('upcomingPeriods ordena e esconde os que já acabaram', () => {
  const past = bookingPeriod(d('2026-01-01'), 1);
  const later = bookingPeriod(d('2027-09-01'), 1);
  const soon = bookingPeriod(d('2027-02-01'), 1);
  assert.deepEqual(upcomingPeriods([later, past, soon], d('2026-12-22')), [soon, later]);
});
