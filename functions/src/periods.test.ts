import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { bookingPeriod, conflictingPeriod, suggestMoveInDate } from './periods';

const d = (iso: string) => new Date(`${iso}T00:00:00`);

test('pedido que choca com datas reservadas é detetado', () => {
  const reserved = [bookingPeriod(d('2027-02-01'), 6)];
  assert.ok(conflictingPeriod(bookingPeriod(d('2027-07-15'), 1), reserved));
  assert.equal(conflictingPeriod(bookingPeriod(d('2027-08-01'), 1), reserved), undefined);
  assert.equal(
    suggestMoveInDate(d('2027-03-01'), 1, reserved).getTime(),
    d('2027-08-01').getTime(),
  );
});

// A app e as functions usam a mesma lógica: as duas cópias têm de ser iguais.
test('periods.ts igual ao da app', () => {
  const body = (path: string) => readFileSync(path, 'utf8').replace(/^\/\*\*[\s\S]*?\*\/\s*/, '');
  assert.equal(
    body(join(__dirname, '..', 'src', 'periods.ts')),
    body(join(__dirname, '..', '..', 'src', 'features', 'bookings', 'periods.ts')),
  );
});
