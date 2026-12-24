import { getLanguage, t } from '@/i18n';

/**
 * As mensagens de sistema ficam guardadas em português (as duas pessoas podem
 * usar línguas diferentes) e são traduzidas ao mostrar. O que não for
 * reconhecido, como as mensagens escritas pelas pessoas, fica como está.
 */
const WEEKDAYS: Record<string, string> = {
  'segunda-feira': 'Monday',
  'terça-feira': 'Tuesday',
  'quarta-feira': 'Wednesday',
  'quinta-feira': 'Thursday',
  'sexta-feira': 'Friday',
  sábado: 'Saturday',
  domingo: 'Sunday',
};

const MONTHS: Record<string, string> = {
  janeiro: 'January',
  fevereiro: 'February',
  março: 'March',
  abril: 'April',
  maio: 'May',
  junho: 'June',
  julho: 'July',
  agosto: 'August',
  setembro: 'September',
  outubro: 'October',
  novembro: 'November',
  dezembro: 'December',
};

/** "sábado, 26 de dezembro, às 15:00" → "Saturday 26 December at 15:00". */
const englishVisit = (visit: string): string =>
  visit.replace(
    /^(\S+), (\d+) de (\S+), às (\d\d:\d\d)$/,
    (_, weekday, day, month, time) =>
      `${WEEKDAYS[weekday] ?? weekday} ${day} ${MONTHS[month] ?? month} at ${time}`,
  );

/** Textos do servidor, iguais aos de `functions/src` (um teste confirma-o). */
export const MATCH_MESSAGE =
  '🎉 É um match! Há interesse dos dois lados. Combinem os detalhes por aqui; a proposta de reserva envia-se na página do quarto.';
export const DATES_TAKEN_REASON =
  'Estas datas já estão reservadas. Pode enviar uma proposta para outra data.';

export const ROOM_REMOVED_REASON = 'O senhorio retirou este quarto.';

/** Motivo da recusa: traduz os automáticos; o que o senhorio escreveu fica igual. */
export const declineReasonText = (reason: string): string =>
  reason === DATES_TAKEN_REASON || reason === ROOM_REMOVED_REASON ? t(reason) : reason;

const PATTERNS: [RegExp, (value: string) => string][] = [
  [
    /^✅ Proposta aceite\. Visita marcada para (.+)\.$/,
    (visit) => `✅ Request accepted. Viewing booked for ${englishVisit(visit)}.`,
  ],
  [/^📅 Nova data da visita: (.+)\.$/, (visit) => `📅 New viewing date: ${englishVisit(visit)}.`],
  [/^Proposta recusada: ([\s\S]+)$/, (note) => `Request declined: ${declineReasonText(note)}`],
  // Mensagens das primeiras versões da app.
  [
    /^✅ Perfil aceite: entrada a (.+) meses\)$/,
    (stay) => `✅ Profile accepted: moving in ${stay} months)`,
  ],
];

export function systemMessageText(text: string): string {
  if (getLanguage() === 'pt') return text;
  for (const [pattern, translate] of PATTERNS) {
    const match = text.match(pattern);
    if (match) return translate(match[1]);
  }
  // Só textos do sistema: um "Olá!" escrito por alguém não se traduz.
  return text === MATCH_MESSAGE || text === 'Proposta recusada' ? t(text) : text;
}
