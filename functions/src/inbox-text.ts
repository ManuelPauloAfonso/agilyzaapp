import { formatDate, formatVisit, months } from './templates';

/**
 * Textos completos das notificações de reserva para o ecrã Notificações da
 * app (a push leva só a primeira frase, cortada a 180 caracteres).
 */

export function requestFullBody(input: {
  studentName: string;
  roomTitle: string;
  moveInDate: Date;
  durationMonths: number;
  message?: string;
}): string {
  const lines = [
    `${input.studentName} enviou uma proposta para ${input.roomTitle}.`,
    `Entrada a ${formatDate(input.moveInDate)}, por ${months(input.durationMonths)}.`,
  ];
  const message = input.message?.trim();
  if (message) lines.push(`Mensagem: “${message}”`);
  return lines.join('\n\n');
}

export function decisionFullBody(input: {
  accepted: boolean;
  roomTitle: string;
  moveInDate: Date;
  declineReason?: string;
  visitAt?: Date;
}): string {
  if (input.accepted) {
    return [
      `A tua proposta para ${input.roomTitle}, com entrada a ${formatDate(input.moveInDate)}, foi aceite.`,
      ...(input.visitAt ? [`Visita marcada para ${formatVisit(input.visitAt)}.`] : []),
      'Combina a morada e os detalhes com o senhorio na conversa. Se não puderes nesse dia, pede-lhe outra data.',
    ].join('\n\n');
  }
  const lines = [`A tua proposta para ${input.roomTitle} não foi aceite.`];
  const reason = input.declineReason?.trim();
  if (reason) lines.push(`Motivo: ${reason}`);
  return lines.join('\n\n');
}

export function visitChangedFullBody(input: { roomTitle: string; visitAt: Date }): string {
  return `A visita a ${input.roomTitle} ficou marcada para ${formatVisit(input.visitAt)}.\n\nSe não puderes nesse dia, pede outra data ao senhorio na conversa.`;
}
