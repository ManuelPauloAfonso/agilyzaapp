import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Modelos dos emails. Os de conta (`confirmar-email.html`,
 * `redefinir-palavra-passe.html`) são os mesmos do worker, sem alterações; os
 * restantes usam `layout.html`, tirado desses modelos, para terem o mesmo
 * design (o teste `templates.test.ts` garante que o layout os reproduz).
 */

export type Email = { subject: string; html: string; text: string };

const EMAILS_DIR = join(__dirname, '..', 'emails');
const read = (name: string) => readFileSync(join(EMAILS_DIR, name), 'utf8');

const VERIFY_HTML = read('confirmar-email.html');
const RESET_HTML = read('redefinir-palavra-passe.html');
const LAYOUT_HTML = read('layout.html');

export const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

/** Texto em destaque, como o email em "Confirma o teu email". */
export const strong = (value: string): string =>
  `<strong style="color:#0f172a;">${escapeHtml(value)}</strong>`;

const PARAGRAPH = 'font-size:16px;line-height:24px;color:#475569;';

/**
 * Parágrafos do corpo (HTML já escapado). O primeiro é a saudação e o último
 * fica afastado do botão, como nos modelos originais.
 */
function body(paragraphs: string[]): string {
  return paragraphs
    .map((html, i) => {
      const last = i === paragraphs.length - 1;
      const margin = last ? '0 0 28px' : i === 0 ? '0 0 6px' : '0 0 16px';
      return `<p style="margin:${margin};${PARAGRAPH}">${html}</p>`;
    })
    .join('\n        ');
}

export type LayoutInput = {
  /** HTML do círculo: entidade de um emoji (ex.: `&#128197;`) ou `<img>` de `agilyza.pt/email/icones/`. */
  icon: string;
  title: string;
  /** HTML já escapado (usa `escapeHtml`/`strong`). */
  paragraphs: string[];
  button: string;
  link: string;
  footnote: string;
};

/** Preenche `layout.html`. `link` e os textos simples são escapados aqui. */
export function renderLayout(input: LayoutInput): string {
  return LAYOUT_HTML.replaceAll('%ICON%', () => input.icon)
    .replaceAll('%TITLE%', () => escapeHtml(input.title))
    .replaceAll('%BODY%', () => body(input.paragraphs))
    .replaceAll('%BUTTON%', () => escapeHtml(input.button))
    .replaceAll('%FOOTNOTE%', () => escapeHtml(input.footnote))
    .replaceAll('%LINK%', () => escapeHtml(input.link));
}

// ---------------------------------------------------------------------------
// Formatação
// ---------------------------------------------------------------------------

const DATE_FORMAT = new Intl.DateTimeFormat('pt-PT', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Lisbon',
});

export const formatDate = (date: Date): string => DATE_FORMAT.format(date);

const VISIT_DAY = new Intl.DateTimeFormat('pt-PT', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Lisbon',
});
const VISIT_TIME = new Intl.DateTimeFormat('pt-PT', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Europe/Lisbon',
});

/** "sábado, 26 de dezembro, às 15:00" (igual a `formatVisit` da app). */
export const formatVisit = (date: Date): string =>
  `${VISIT_DAY.format(date)}, às ${VISIT_TIME.format(date)}`;

export const months = (n: number) => (n === 1 ? '1 mês' : `${n} meses`);

/** "Ana Silva" → "Ana". Vazio se não houver nome. */
export const firstName = (name: unknown): string =>
  typeof name === 'string' ? (name.trim().split(/\s+/)[0] ?? '') : '';

const greeting = (name: string) => (name ? `Olá, ${escapeHtml(name)},` : 'Olá,');
const greetingText = (name: string) => (name ? `Olá, ${name},` : 'Olá,');

const truncate = (value: string, max: number) =>
  value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;

const BOOKINGS_FOOTNOTE =
  'Recebes este email porque tens as notificações de propostas ligadas. Podes desligá-las no Perfil, em Notificações.';
const MESSAGES_FOOTNOTE =
  'Recebes este email porque tens as notificações de mensagens ligadas. Podes desligá-las no Perfil, em Notificações.';

const plain = (lines: (string | false | undefined)[]) =>
  lines.filter((line): line is string => typeof line === 'string').join('\n\n');

// ---------------------------------------------------------------------------
// Conta (modelos do worker)
// ---------------------------------------------------------------------------

const fillAccount = (html: string, email: string, link: string) =>
  html.replaceAll('%EMAIL%', () => escapeHtml(email)).replaceAll('%LINK%', () => escapeHtml(link));

export function verifyEmail(email: string, link: string): Email {
  return {
    subject: 'Confirma o teu email',
    html: fillAccount(VERIFY_HTML, email, link),
    text: `Olá,\n\nBem-vindo à Agilyza! Só falta confirmares que ${email} é o teu email. Abre este link para ativares a tua conta:\n${link}\n\nSe não criaste uma conta na Agilyza, ignora este email.`,
  };
}

export function passwordReset(email: string, link: string): Email {
  return {
    subject: 'Redefinir palavra-passe',
    html: fillAccount(RESET_HTML, email, link),
    text: `Olá,\n\nRecebemos um pedido para redefinir a palavra-passe da conta ${email}. Abre este link para escolheres uma nova:\n${link}\n\nSe não pediste esta alteração, ignora este email. A tua palavra-passe continua igual.`,
  };
}

/** Enviado ao email novo; o aviso ao email antigo é o do próprio Firebase. */
export function confirmNewEmail(newEmail: string, link: string): Email {
  return {
    subject: 'Confirma o teu novo email',
    html: renderLayout({
      icon: '&#9993;&#65039;',
      title: 'Confirma o teu novo email',
      paragraphs: [
        'Olá,',
        `Pediste para passares a usar ${strong(newEmail)} na tua conta Agilyza. Carrega no botão abaixo para confirmares a alteração.`,
      ],
      button: 'Confirmar novo email',
      link,
      footnote:
        'Se não pediste esta alteração, ignora este email. O email da conta continua igual.',
    }),
    text: `Olá,\n\nPediste para passares a usar ${newEmail} na tua conta Agilyza. Abre este link para confirmares a alteração:\n${link}\n\nSe não pediste esta alteração, ignora este email. O email da conta continua igual.`,
  };
}

// ---------------------------------------------------------------------------
// Reservas
// ---------------------------------------------------------------------------

export type NewBookingInput = {
  landlordName: string;
  studentName: string;
  roomTitle: string;
  moveInDate: Date;
  durationMonths: number;
  message?: string;
  link: string;
};

/** Para o senhorio: um estudante enviou uma proposta para um quarto. */
export function newBookingRequest(input: NewBookingInput): Email {
  const when = `Entrada a ${formatDate(input.moveInDate)}, por ${months(input.durationMonths)}.`;
  const message = input.message?.trim() ? truncate(input.message.trim(), 300) : '';
  return {
    subject: `Nova proposta de reserva: ${input.roomTitle}`,
    html: renderLayout({
      icon: '&#127968;',
      title: 'Nova proposta de reserva',
      paragraphs: [
        greeting(input.landlordName),
        `${strong(input.studentName)} enviou-te uma proposta para o quarto ${strong(input.roomTitle)}. ${escapeHtml(when)}`,
        ...(message ? [`«${escapeHtml(message)}»`] : []),
        'Vê a proposta e, se te interessar, aceita-a e escolhe o dia da visita.',
      ],
      button: 'Ver proposta',
      link: input.link,
      footnote: BOOKINGS_FOOTNOTE,
    }),
    text: plain([
      greetingText(input.landlordName),
      `${input.studentName} enviou-te uma proposta para o quarto ${input.roomTitle}. ${when}`,
      message && `«${message}»`,
      `Vê a proposta e, se te interessar, aceita-a e escolhe o dia da visita:\n${input.link}`,
      BOOKINGS_FOOTNOTE,
    ]),
  };
}

export type BookingDecisionInput = {
  studentName: string;
  landlordName: string;
  roomTitle: string;
  moveInDate: Date;
  status: 'accepted' | 'declined';
  declineReason?: string;
  /** Visita marcada ao aceitar (as versões antigas da app não a enviam). */
  visitAt?: Date;
  link: string;
};

/** Para o estudante: o senhorio aceitou ou recusou a proposta. */
export function bookingDecision(input: BookingDecisionInput): Email {
  const who = input.landlordName || 'O senhorio';
  if (input.status === 'accepted') {
    const intro = `aceitou a tua proposta para o quarto ${input.roomTitle}, com entrada a ${formatDate(input.moveInDate)}.`;
    const visit = input.visitAt ? formatVisit(input.visitAt) : '';
    const next =
      'Fala com o senhorio pelas mensagens da app para combinarem a morada e os detalhes';
    return {
      subject: visit ? `Proposta aceite: visita ${visit}` : 'A tua proposta foi aceite',
      html: renderLayout({
        icon: '&#127881;',
        title: 'Proposta aceite',
        paragraphs: [
          greeting(input.studentName),
          `${strong(who)} aceitou a tua proposta para o quarto ${strong(input.roomTitle)}, com entrada a ${escapeHtml(formatDate(input.moveInDate))}.`,
          ...(visit ? [`Visita marcada para ${strong(visit)}.`] : []),
          `${next}.`,
        ],
        button: 'Ver propostas',
        link: input.link,
        footnote: BOOKINGS_FOOTNOTE,
      }),
      text: plain([
        greetingText(input.studentName),
        `${who} ${intro}`,
        visit && `Visita marcada para ${visit}.`,
        `${next}:\n${input.link}`,
        BOOKINGS_FOOTNOTE,
      ]),
    };
  }

  const reason = input.declineReason?.trim() ? truncate(input.declineReason.trim(), 300) : '';
  return {
    subject: 'A tua proposta não foi aceite',
    html: renderLayout({
      icon: '&#128269;',
      title: 'Proposta recusada',
      paragraphs: [
        greeting(input.studentName),
        `A tua proposta para o quarto ${strong(input.roomTitle)} não foi aceite.${reason ? ` Motivo: «${escapeHtml(reason)}»` : ''}`,
        'Há mais quartos à tua espera na Agilyza.',
      ],
      button: 'Procurar quartos',
      link: input.link,
      footnote: BOOKINGS_FOOTNOTE,
    }),
    text: plain([
      greetingText(input.studentName),
      `A tua proposta para o quarto ${input.roomTitle} não foi aceite.${reason ? ` Motivo: «${reason}»` : ''}`,
      `Há mais quartos à tua espera na Agilyza:\n${input.link}`,
      BOOKINGS_FOOTNOTE,
    ]),
  };
}

export type VisitChangedInput = {
  studentName: string;
  landlordName: string;
  roomTitle: string;
  visitAt: Date;
  link: string;
};

/** Para o estudante: o senhorio marcou outra data para a visita. */
export function visitChanged(input: VisitChangedInput): Email {
  const who = input.landlordName || 'O senhorio';
  const visit = formatVisit(input.visitAt);
  const next = 'Se não puderes nesse dia, combina outra data com o senhorio nas mensagens da app';
  return {
    subject: `Nova data da visita: ${visit}`,
    html: renderLayout({
      icon: '&#128197;',
      title: 'Nova data da visita',
      paragraphs: [
        greeting(input.studentName),
        `${strong(who)} marcou a visita ao quarto ${strong(input.roomTitle)} para ${strong(visit)}.`,
        `${next}.`,
      ],
      button: 'Ver propostas',
      link: input.link,
      footnote: BOOKINGS_FOOTNOTE,
    }),
    text: plain([
      greetingText(input.studentName),
      `${who} marcou a visita ao quarto ${input.roomTitle} para ${visit}.`,
      `${next}:\n${input.link}`,
      BOOKINGS_FOOTNOTE,
    ]),
  };
}

// ---------------------------------------------------------------------------
// Mensagens
// ---------------------------------------------------------------------------

export type DigestConversation = { name: string; roomTitle: string; count: number };

const MAX_LISTED = 5;
const messagesLabel = (n: number) => (n === 1 ? '1 mensagem' : `${n} mensagens`);
const conversationsLabel = (n: number) => (n === 1 ? '1 conversa' : `${n} conversas`);

/** Resumo diário das mensagens por ler. */
export function unreadDigest(input: {
  name: string;
  conversations: DigestConversation[];
  link: string;
}): Email {
  const total = input.conversations.reduce((sum, c) => sum + c.count, 0);
  const listed = input.conversations.slice(0, MAX_LISTED);
  const rest = input.conversations.length - listed.length;
  const summary = `por ler em ${conversationsLabel(input.conversations.length)}:`;
  const lines = listed.map((c) => `${c.name} · ${c.roomTitle} (${c.count})`);
  if (rest > 0) lines.push(`e mais ${conversationsLabel(rest)}`);

  return {
    subject: `Tens ${messagesLabel(total)} por ler`,
    html: renderLayout({
      icon: '&#128172;',
      title: 'Mensagens por ler',
      paragraphs: [
        greeting(input.name),
        `Tens ${strong(messagesLabel(total))} ${summary}`,
        lines
          .map((line, i) =>
            i < listed.length
              ? `${strong(listed[i].name)} · ${escapeHtml(listed[i].roomTitle)} (${listed[i].count})`
              : escapeHtml(line),
          )
          .join('<br>'),
      ],
      button: 'Abrir mensagens',
      link: input.link,
      footnote: MESSAGES_FOOTNOTE,
    }),
    text: plain([
      greetingText(input.name),
      `Tens ${messagesLabel(total)} ${summary}\n${lines.join('\n')}`,
      `Abre as mensagens na app:\n${input.link}`,
      MESSAGES_FOOTNOTE,
    ]),
  };
}
