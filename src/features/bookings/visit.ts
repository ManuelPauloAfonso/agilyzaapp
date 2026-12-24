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
