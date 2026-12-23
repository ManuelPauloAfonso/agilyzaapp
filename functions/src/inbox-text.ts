import { formatDate, months } from './templates';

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
    `${input.studentName} enviou o perfil para ${input.roomTitle}.`,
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
}): string {
  if (input.accepted) {
    return `O teu perfil para ${input.roomTitle}, com entrada a ${formatDate(input.moveInDate)}, foi aceite. Combina os próximos passos com o senhorio na conversa.`;
  }
  const lines = [`O teu perfil para ${input.roomTitle} não foi aceite.`];
  const reason = input.declineReason?.trim();
  if (reason) lines.push(`Motivo: ${reason}`);
  return lines.join('\n\n');
}
