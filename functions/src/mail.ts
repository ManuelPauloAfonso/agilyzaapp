import { Resend } from 'resend';

import { EMAIL_FROM, EMAIL_REPLY_TO, RESEND_API_KEY } from './config';
import type { Email } from './templates';

let client: Resend | undefined;

/**
 * Envia pela Resend. Lança erro se falhar. `idempotencyKey` evita duplicados
 * quando o Firestore ou o Scheduler repetem o evento (a Resend guarda-a 24 h).
 */
export async function sendEmail(
  to: string,
  email: Email,
  options: { idempotencyKey?: string; tag: string },
): Promise<void> {
  client ??= new Resend(RESEND_API_KEY.value());
  const { error } = await client.emails.send(
    {
      from: EMAIL_FROM,
      to: [to],
      replyTo: EMAIL_REPLY_TO,
      subject: email.subject,
      html: email.html,
      text: email.text,
      tags: [{ name: 'type', value: options.tag }],
    },
    options.idempotencyKey ? { idempotencyKey: options.idempotencyKey } : undefined,
  );
  // Só o tipo do erro: a mensagem da Resend pode trazer endereços de email.
  if (error) throw new Error(`Resend ${error.name}`);
}
