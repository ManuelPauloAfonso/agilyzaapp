import { type Lang, say } from './lang';
import { formatDate, formatVisit, months } from './templates';

/**
 * Textos completos das notificações de reserva para o ecrã Notificações da
 * app (a push leva só a primeira frase, cortada a 180 caracteres).
 */

export function requestFullBody(
  input: {
    studentName: string;
    roomTitle: string;
    moveInDate: Date;
    durationMonths: number;
    message?: string;
  },
  lang: Lang = 'pt',
): string {
  const date = formatDate(input.moveInDate, lang);
  const stay = months(input.durationMonths, lang);
  const lines = [
    say(
      lang,
      `${input.studentName} enviou uma proposta para ${input.roomTitle}.`,
      `${input.studentName} sent a request for ${input.roomTitle}.`,
    ),
    say(lang, `Entrada a ${date}, por ${stay}.`, `Moving in on ${date}, for ${stay}.`),
  ];
  const message = input.message?.trim();
  if (message) lines.push(say(lang, `Mensagem: “${message}”`, `Message: “${message}”`));
  return lines.join('\n\n');
}

export function decisionFullBody(
  input: {
    accepted: boolean;
    roomTitle: string;
    moveInDate: Date;
    declineReason?: string;
    visitAt?: Date;
  },
  lang: Lang = 'pt',
): string {
  if (input.accepted) {
    const date = formatDate(input.moveInDate, lang);
    const visit = input.visitAt ? formatVisit(input.visitAt, lang) : '';
    return [
      say(
        lang,
        `A tua proposta para ${input.roomTitle}, com entrada a ${date}, foi aceite.`,
        `Your request for ${input.roomTitle}, moving in on ${date}, was accepted.`,
      ),
      ...(visit
        ? [say(lang, `Visita marcada para ${visit}.`, `Viewing booked for ${visit}.`)]
        : []),
      say(
        lang,
        'Combina a morada e os detalhes com o senhorio na conversa. Se não puderes nesse dia, pede-lhe outra data.',
        "Agree on the address and details with the landlord in the conversation. If you can't make it that day, ask for another date.",
      ),
    ].join('\n\n');
  }
  const lines = [
    say(
      lang,
      `A tua proposta para ${input.roomTitle} não foi aceite.`,
      `Your request for ${input.roomTitle} wasn't accepted.`,
    ),
  ];
  const reason = declineReasonText(input.declineReason?.trim(), lang);
  if (reason) lines.push(say(lang, `Motivo: ${reason}`, `Reason: ${reason}`));
  return lines.join('\n\n');
}

export function visitChangedFullBody(
  input: { roomTitle: string; visitAt: Date },
  lang: Lang = 'pt',
): string {
  const visit = formatVisit(input.visitAt, lang);
  return say(
    lang,
    `A visita a ${input.roomTitle} ficou marcada para ${visit}.\n\nSe não puderes nesse dia, pede outra data ao senhorio na conversa.`,
    `The viewing of ${input.roomTitle} is booked for ${visit}.\n\nIf you can't make it that day, ask the landlord for another date in the conversation.`,
  );
}

/** Motivo automático quando as datas já estão reservadas (guardado em português). */
export const DATES_TAKEN_REASON =
  'Estas datas já estão reservadas. Pode enviar uma proposta para outra data.';

/** Motivo automático quando o senhorio apaga o quarto (guardado em português). */
export const ROOM_REMOVED_REASON = 'O senhorio retirou este quarto.';

const REASONS_EN: Record<string, string> = {
  [DATES_TAKEN_REASON]: 'These dates are already booked. You can send a request for another date.',
  [ROOM_REMOVED_REASON]: 'The landlord removed this room.',
};

/** Traduz só os motivos automáticos; o que o senhorio escreveu fica igual. */
export const declineReasonText = (reason: string | undefined, lang: Lang): string =>
  reason ? say(lang, reason, REASONS_EN[reason] ?? reason) : '';

/** Notificação e email quando o quarto de uma proposta ativa é apagado. */
export function roomRemovedText(roomTitle: string, hadVisit: boolean, lang: Lang = 'pt') {
  return {
    title: say(lang, 'Quarto já não disponível', 'Room no longer available'),
    body: say(
      lang,
      `O senhorio retirou ${roomTitle}. A tua proposta fica sem efeito${hadVisit ? ' e a visita foi cancelada' : ''}.`,
      `The landlord removed ${roomTitle}. Your request no longer applies${hadVisit ? ' and the viewing is cancelled' : ''}.`,
    ),
  };
}
