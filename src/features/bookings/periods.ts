/**
 * Datas reservadas de um quarto. Um período começa na data de entrada e acaba
 * (sem a incluir) `durationMonths` meses depois. Sem dependências de React
 * Native para ser testado com `node --test` (`periods.test.ts`). A mesma lógica
 * está em `functions/src/periods.ts`, que recusa pedidos sobrepostos no servidor.
 */

export type Period = { start: Date; end: Date };

const startOfDay = (date: Date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

/** Data de entrada + n meses (31 jan + 1 mês = 28/29 fev, não 3 mar). */
export function addMonths(date: Date, months: number): Date {
  const d = startOfDay(date);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d;
}

export function bookingPeriod(moveInDate: Date, durationMonths: number): Period {
  const start = startOfDay(moveInDate);
  return { start, end: addMonths(start, durationMonths) };
}

export const overlaps = (a: Period, b: Period): boolean => a.start < b.end && b.start < a.end;

/** Primeiro período reservado que choca com `wanted`, se houver. */
export function conflictingPeriod(wanted: Period, reserved: Period[]): Period | undefined {
  return reserved.find((period) => overlaps(wanted, period));
}

/**
 * Primeira data de entrada, a partir de `desired`, em que `durationMonths`
 * meses cabem sem chocar com as datas reservadas.
 */
export function suggestMoveInDate(desired: Date, durationMonths: number, reserved: Period[]): Date {
  let start = startOfDay(desired);
  // Cada volta salta para o fim de um período; no máximo uma por período.
  for (let i = 0; i <= reserved.length; i++) {
    const conflict = conflictingPeriod(bookingPeriod(start, durationMonths), reserved);
    if (!conflict) return start;
    start = startOfDay(conflict.end);
  }
  return start;
}

/** Períodos ordenados e só os que ainda não acabaram (para mostrar ao estudante). */
export function upcomingPeriods(reserved: Period[], today: Date = new Date()): Period[] {
  const now = startOfDay(today);
  return reserved
    .filter((period) => period.end > now)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}
