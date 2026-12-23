import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

import { type MatchPreferences, type MatchRoom, MIN_MATCH_SCORE, scoreMatch } from './score';

const today = new Date(2027, 0, 10);
const prefs: MatchPreferences = {
  city: 'Évora',
  maxBudget: 400,
  moveInDate: new Date(2027, 1, 1),
  durationMonths: 6,
  roomTypes: [],
  privateBathroom: false,
  billsIncluded: false,
  furnished: false,
};
const room: MatchRoom = {
  city: 'evora ',
  pricePerMonth: 350,
  billsIncluded: false,
  roomType: 'single',
  furnished: true,
  privateBathroom: false,
  availableFrom: new Date(2027, 0, 1),
  reservedPeriods: [],
};
const score = (p: Partial<MatchPreferences> = {}, r: Partial<MatchRoom> = {}) =>
  scoreMatch({ ...prefs, ...p }, { ...room, ...r }, today);

describe('scoreMatch', () => {
  test('tudo certo dá 100, sem ligar a acentos nem espaços na cidade', () => {
    assert.equal(score()?.score, 100);
    assert.ok(score()?.reasons.every((r) => r.ok));
  });

  test('outra cidade nunca é compatível', () => {
    assert.equal(score({ city: 'Lisboa' }), null);
  });

  test('um pouco acima do orçamento desce; muito acima deixa de ser compatível', () => {
    const slightly = score({}, { pricePerMonth: 420 });
    assert.ok(slightly && slightly.score < 100 && slightly.score >= MIN_MATCH_SCORE);
    assert.equal(slightly.reasons[0].label, 'Acima do orçamento');
    const far = score({}, { pricePerMonth: 600 });
    assert.ok(far && far.score < MIN_MATCH_SCORE);
  });

  test('datas reservadas ou muito tarde deixam de ser compatíveis', () => {
    const reserved = score(
      {},
      { reservedPeriods: [{ start: new Date(2027, 2, 1), end: new Date(2027, 8, 1) }] },
    );
    assert.ok(reserved && reserved.score < MIN_MATCH_SCORE);
    assert.equal(reserved.reasons[1].label, 'Reservado nessas datas');
    const late = score({}, { availableFrom: new Date(2027, 5, 1) });
    assert.ok(late && late.score < MIN_MATCH_SCORE);
  });

  test('data de entrada que já passou conta a partir de hoje', () => {
    assert.equal(score({ moveInDate: new Date(2026, 8, 1) })?.score, 100);
  });

  test('preferências só afinam', () => {
    const result = score({ roomTypes: ['studio'], privateBathroom: true, furnished: true });
    assert.equal(result?.score, 83);
    assert.deepEqual(
      result?.reasons.slice(2).map((r) => r.ok),
      [false, false, true],
    );
  });

  test('a cópia do servidor é igual', () => {
    const app = readFileSync('src/features/match/score.ts', 'utf8');
    const server = readFileSync('functions/src/match-score.ts', 'utf8');
    assert.equal(server, app.replace("'../bookings/periods'", "'./periods'"));
  });
});
