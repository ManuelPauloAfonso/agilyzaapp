import { getLanguage, type Language, locale } from '@/i18n';

const time = (date: Date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

/** "sexta-feira, 26 de dezembro, às 15:00" (nas notificações: `formatVisit` das functions). */
export function formatVisit(date: Date, language: Language = getLanguage()): string {
  const day = new Intl.DateTimeFormat(language === 'pt' ? 'pt-PT' : locale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return `${day}${language === 'pt' ? ', às' : ' at'} ${time(date)}`;
}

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

type VisitBooking = { id: string; status: string; visitAt?: Date };

const minuteOf = (date: Date) => Math.floor(date.getTime() / 60_000);

/** Outra visita já marcada para o mesmo dia e hora (o servidor confirma o mesmo). */
export const visitAtSameTime = <T extends VisitBooking>(
  bookings: T[],
  bookingId: string | undefined,
  date: Date,
): T | undefined =>
  bookings.find(
    (b) =>
      b.id !== bookingId &&
      b.status === 'accepted' &&
      !!b.visitAt &&
      minuteOf(b.visitAt) === minuteOf(date),
  );

/** Sugestão inicial livre: amanhã às 15:00 ou, se já houver visita, a hora seguinte. */
export function freeVisitDate(bookings: VisitBooking[], now = new Date()): Date {
  const date = defaultVisitDate(now);
  while (visitAtSameTime(bookings, undefined, date)) date.setHours(date.getHours() + 1);
  return date;
}
