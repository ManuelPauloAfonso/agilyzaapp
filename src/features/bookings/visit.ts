const VISIT_DAY = new Intl.DateTimeFormat('pt-PT', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const time = (date: Date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

/** "sexta-feira, 26 de dezembro, às 15:00" (nas notificações: `formatVisit` das functions). */
export const formatVisit = (date: Date): string => `${VISIT_DAY.format(date)}, às ${time(date)}`;

/** Sugestão inicial: amanhã às 15:00. */
export function defaultVisitDate(now = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 15, 0);
}

/** Junta o dia de uma data com as horas de outra (seletores separados). */
export function combineDayAndTime(day: Date, hours: Date): Date {
  return new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    hours.getHours(),
    hours.getMinutes(),
  );
}

/** A visita tem de ser no futuro (`firestore.rules` impõe o mesmo). */
export const isValidVisitDate = (date: Date, now = new Date()): boolean =>
  date.getTime() > now.getTime();
