import { bookingPeriod, conflictingPeriod, type Period } from '../bookings/periods';

/**
 * Compatibilidade entre o que o estudante procura e um quarto (0 a 100). A cidade
 * é obrigatória; orçamento e datas pesam mais; as preferências só afinam. Nunca
 * usa nacionalidade, género nem outros dados pessoais. O mesmo código está em
 * `src/features/match/score.ts` (app) e `functions/src/match-score.ts` (servidor);
 * `score.test.ts` confirma que são iguais.
 */

export type MatchPreferences = {
  city: string;
  maxBudget: number;
  moveInDate: Date;
  durationMonths: number;
  /** Vazio = qualquer tipo. */
  roomTypes: string[];
  privateBathroom: boolean;
  billsIncluded: boolean;
  furnished: boolean;
};

export type MatchRoom = {
  city: string;
  pricePerMonth: number;
  billsIncluded: boolean;
  roomType: string;
  furnished: boolean;
  privateBathroom: boolean;
  availableFrom: Date;
  reservedPeriods: Period[];
};

export type MatchReason = { ok: boolean; label: string };
export type MatchScore = { score: number; reasons: MatchReason[] };

/** A partir daqui o quarto conta como compatível. */
export const MIN_MATCH_SCORE = 60;

const BUDGET_WEIGHT = 45;
const DATES_WEIGHT = 30;
const EXTRAS_WEIGHT = 25;
/** Acima do orçamento, a pontuação desce até 0 quando passa 25%. */
const BUDGET_TOLERANCE = 0.25;
/** Quarto livre depois da entrada: desce até 0 aos 60 dias. */
const LATE_DAYS = 60;
/** Teto quando o orçamento ou as datas falham por completo. */
const BROKEN_CAP = 50;
const DAY_MS = 24 * 60 * 60_000;

export const cityKey = (city: string): string =>
  city
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/** `null` se o quarto for de outra cidade. */
export function scoreMatch(
  prefs: MatchPreferences,
  room: MatchRoom,
  today: Date = new Date(),
): MatchScore | null {
  if (cityKey(prefs.city) !== cityKey(room.city)) return null;

  const over = room.pricePerMonth / prefs.maxBudget - 1;
  const budget = over <= 0 ? 1 : Math.max(0, 1 - over / BUDGET_TOLERANCE);

  // Uma data de entrada que já passou conta como "o mais cedo possível".
  const moveIn = prefs.moveInDate > today ? prefs.moveInDate : today;
  const reserved = conflictingPeriod(
    bookingPeriod(moveIn, prefs.durationMonths),
    room.reservedPeriods,
  );
  const lateDays = Math.max(0, (room.availableFrom.getTime() - moveIn.getTime()) / DAY_MS);
  const dates = reserved ? 0 : lateDays < 1 ? 1 : Math.max(0, 1 - lateDays / LATE_DAYS);

  const reasons: MatchReason[] = [
    { ok: budget === 1, label: budget === 1 ? 'Dentro do orçamento' : 'Acima do orçamento' },
    {
      ok: dates === 1,
      label:
        dates === 1
          ? 'Livre na data de entrada'
          : reserved
            ? 'Reservado nessas datas'
            : 'Só fica livre mais tarde',
    },
  ];

  const extras: MatchReason[] = [];
  if (prefs.roomTypes.length > 0) {
    const ok = prefs.roomTypes.includes(room.roomType);
    extras.push({ ok, label: ok ? 'Tipo de quarto preferido' : 'Outro tipo de quarto' });
  }
  if (prefs.privateBathroom) {
    const ok = room.privateBathroom;
    extras.push({ ok, label: ok ? 'WC privativo' : 'Sem WC privativo' });
  }
  if (prefs.billsIncluded) {
    const ok = room.billsIncluded;
    extras.push({ ok, label: ok ? 'Despesas incluídas' : 'Despesas não incluídas' });
  }
  if (prefs.furnished) {
    const ok = room.furnished;
    extras.push({ ok, label: ok ? 'Mobilado' : 'Não mobilado' });
  }

  const extrasScore =
    extras.length === 0 ? 1 : extras.filter((reason) => reason.ok).length / extras.length;
  const total = budget * BUDGET_WEIGHT + dates * DATES_WEIGHT + extrasScore * EXTRAS_WEIGHT;
  const capped = budget === 0 || dates === 0 ? Math.min(total, BROKEN_CAP) : total;
  return { score: Math.floor(capped), reasons: [...reasons, ...extras] };
}
