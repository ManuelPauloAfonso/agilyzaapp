import verifyHtml from '../emails/confirmar-email.html';
import resetHtml from '../emails/redefinir-palavra-passe.html';

import type { LinkType } from './google';
import type { Env } from './index';

type Template = { html: string; subject: string; text: (email: string, link: string) => string };

const TEMPLATES: Record<LinkType, Template> = {
  VERIFY_EMAIL: {
    html: verifyHtml,
    subject: 'Confirma o teu email',
    text: (email, link) =>
      `Olá,\n\nBem-vindo à Agilyza! Só falta confirmares que ${email} é o teu email. Abre este link para ativares a tua conta:\n${link}\n\nSe não criaste uma conta na Agilyza, ignora este email.`,
  },
  PASSWORD_RESET: {
    html: resetHtml,
    subject: 'Redefinir palavra-passe',
    text: (email, link) =>
      `Olá,\n\nRecebemos um pedido para redefinir a palavra-passe da conta ${email}. Abre este link para escolheres uma nova:\n${link}\n\nSe não pediste esta alteração, ignora este email. A tua palavra-passe continua igual.`,
  },
};

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

/** Preenche o modelo e envia-o pelo Resend. Lança erro se falhar. */
export async function sendEmail(env: Env, type: LinkType, to: string, link: string) {
  const { html, subject, text } = TEMPLATES[type];
  const response = await fetch(env.RESEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [to],
      subject,
      html: html
        .replaceAll('%EMAIL%', () => escapeHtml(to))
        .replaceAll('%LINK%', () => escapeHtml(link)),
      text: text(to, link),
    }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) {
    // Só o código e o tipo: a mensagem do Resend pode trazer endereços de email.
    const body = (await response.json().catch(() => null)) as { name?: string } | null;
    throw new Error(`Resend ${response.status} ${body?.name ?? ''}`.trim());
  }
}
