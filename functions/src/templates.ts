import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { type Lang, say } from './lang';

/**
 * Modelos dos emails. Os de conta (`confirmar-email.html`,
 * `redefinir-palavra-passe.html`) são os mesmos do worker, sem alterações; os
 * restantes usam `layout.html`, tirado desses modelos, para terem o mesmo
 * design (o teste `templates.test.ts` garante que o layout os reproduz). Em
 * inglês, todos usam `layout.html`. `lang` é a língua de quem recebe.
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
  lang?: Lang;
};

/** Textos fixos do `layout.html` em inglês. */
const LAYOUT_EN: [string, string][] = [
  ['<html lang="pt-PT">', '<html lang="en">'],
  [
    'Se o botão não funcionar, copia este link para o navegador:',
    "If the button doesn't work, copy this link into your browser:",
  ],
  [
    'Este é um email automático, não respondas a esta mensagem.',
    "This is an automatic email, please don't reply.",
  ],
];

const layout = (lang: Lang) =>
  lang === 'en'
    ? LAYOUT_EN.reduce((html, [pt, en]) => html.replace(pt, en), LAYOUT_HTML)
    : LAYOUT_HTML;

/** Preenche `layout.html`. `link` e os textos simples são escapados aqui. */
export function renderLayout(input: LayoutInput): string {
  return layout(input.lang ?? 'pt')
    .replaceAll('%ICON%', () => input.icon)
    .replaceAll('%TITLE%', () => escapeHtml(input.title))
    .replaceAll('%BODY%', () => body(input.paragraphs))
    .replaceAll('%BUTTON%', () => escapeHtml(input.button))
    .replaceAll('%FOOTNOTE%', () => escapeHtml(input.footnote))
    .replaceAll('%LINK%', () => escapeHtml(input.link));
}

// ---------------------------------------------------------------------------
// Formatação
// ---------------------------------------------------------------------------

const localeOf = (lang: Lang) => say(lang, 'pt-PT', 'en-GB');

export const formatDate = (date: Date, lang: Lang = 'pt'): string =>
  new Intl.DateTimeFormat(localeOf(lang), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Lisbon',
  }).format(date);

/** "sábado, 26 de dezembro, às 15:00" (igual a `formatVisit` da app). */
export function formatVisit(date: Date, lang: Lang = 'pt'): string {
  const day = new Intl.DateTimeFormat(localeOf(lang), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'Europe/Lisbon',
  }).format(date);
  const time = new Intl.DateTimeFormat(localeOf(lang), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Europe/Lisbon',
  }).format(date);
  return `${day}${say(lang, ', às', ' at')} ${time}`;
}

export const months = (n: number, lang: Lang = 'pt') =>
  n === 1 ? say(lang, '1 mês', '1 month') : say(lang, `${n} meses`, `${n} months`);

/** "Ana Silva" → "Ana". Vazio se não houver nome. */
export const firstName = (name: unknown): string =>
  typeof name === 'string' ? (name.trim().split(/\s+/)[0] ?? '') : '';

const greetingText = (name: string, lang: Lang) =>
  name ? say(lang, `Olá, ${name},`, `Hi ${name},`) : say(lang, 'Olá,', 'Hi,');
const greeting = (name: string, lang: Lang) => greetingText(escapeHtml(name), lang);

const truncate = (value: string, max: number) =>
  value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;

const bookingsFootnote = (lang: Lang) =>
  say(
    lang,
    'Recebes este email porque tens as notificações de propostas ligadas. Podes desligá-las no Perfil, em Notificações.',
    "You're getting this email because request notifications are on. You can turn them off in Profile, under Notifications.",
  );
const messagesFootnote = (lang: Lang) =>
  say(
    lang,
    'Recebes este email porque tens as notificações de mensagens ligadas. Podes desligá-las no Perfil, em Notificações.',
    "You're getting this email because message notifications are on. You can turn them off in Profile, under Notifications.",
  );

const plain = (lines: (string | false | undefined)[]) =>
  lines.filter((line): line is string => typeof line === 'string').join('\n\n');

// ---------------------------------------------------------------------------
// Conta (modelos do worker em português; `layout.html` em inglês)
// ---------------------------------------------------------------------------

const fillAccount = (html: string, email: string, link: string) =>
  html.replaceAll('%EMAIL%', () => escapeHtml(email)).replaceAll('%LINK%', () => escapeHtml(link));

/** Círculo com um ícone do site, como nos modelos de conta. */
const iconImage = (name: string) =>
  `<img src="https://agilyza.pt/email/icones/${name}.png" width="36" height="36" alt="" style="display:inline-block;vertical-align:middle;border:0;width:36px;height:36px;">`;

export function verifyEmail(email: string, link: string, lang: Lang = 'pt'): Email {
  if (lang === 'en') {
    const footnote = "If you didn't create an Agilyza account, ignore this email.";
    return {
      subject: 'Confirm your email',
      html: renderLayout({
        lang,
        icon: iconImage('mail-check'),
        title: 'Confirm your email',
        paragraphs: [
          'Hi,',
          `Welcome to Agilyza! Just confirm that ${strong(email)} is your email. Tap the button below to activate your account.`,
        ],
        button: 'Confirm email',
        link,
        footnote,
      }),
      text: `Hi,\n\nWelcome to Agilyza! Just confirm that ${email} is your email. Open this link to activate your account:\n${link}\n\n${footnote}`,
    };
  }
  return {
    subject: 'Confirma o teu email',
    html: fillAccount(VERIFY_HTML, email, link),
    text: `Olá,\n\nBem-vindo à Agilyza! Só falta confirmares que ${email} é o teu email. Abre este link para ativares a tua conta:\n${link}\n\nSe não criaste uma conta na Agilyza, ignora este email.`,
  };
}

export function passwordReset(email: string, link: string, lang: Lang = 'pt'): Email {
  if (lang === 'en') {
    const footnote =
      "If you didn't ask for this change, ignore this email. Your password stays the same.";
    return {
      subject: 'Reset your password',
      html: renderLayout({
        lang,
        icon: iconImage('key-round'),
        title: 'Reset your password',
        paragraphs: [
          'Hi,',
          `We received a request to reset the password for ${strong(email)}. Tap the button below to choose a new one.`,
        ],
        button: 'Reset password',
        link,
        footnote,
      }),
      text: `Hi,\n\nWe received a request to reset the password for ${email}. Open this link to choose a new one:\n${link}\n\n${footnote}`,
    };
  }
  return {
    subject: 'Redefinir palavra-passe',
    html: fillAccount(RESET_HTML, email, link),
    text: `Olá,\n\nRecebemos um pedido para redefinir a palavra-passe da conta ${email}. Abre este link para escolheres uma nova:\n${link}\n\nSe não pediste esta alteração, ignora este email. A tua palavra-passe continua igual.`,
  };
}

/** Enviado ao email novo; o aviso ao email antigo é o do próprio Firebase. */
export function confirmNewEmail(newEmail: string, link: string, lang: Lang = 'pt'): Email {
  const title = say(lang, 'Confirma o teu novo email', 'Confirm your new email');
  const intro = (email: string) =>
    say(
      lang,
      `Pediste para passares a usar ${email} na tua conta Agilyza.`,
      `You asked to use ${email} for your Agilyza account.`,
    );
  const footnote = say(
    lang,
    'Se não pediste esta alteração, ignora este email. O email da conta continua igual.',
    "If you didn't ask for this change, ignore this email. Your account's email stays the same.",
  );
  return {
    subject: title,
    html: renderLayout({
      lang,
      icon: '&#9993;&#65039;',
      title,
      paragraphs: [
        say(lang, 'Olá,', 'Hi,'),
        `${intro(strong(newEmail))} ${say(lang, 'Carrega no botão abaixo para confirmares a alteração.', 'Tap the button below to confirm the change.')}`,
      ],
      button: say(lang, 'Confirmar novo email', 'Confirm new email'),
      link,
      footnote,
    }),
    text: plain([
      say(lang, 'Olá,', 'Hi,'),
      `${intro(newEmail)} ${say(lang, 'Abre este link para confirmares a alteração:', 'Open this link to confirm the change:')}\n${link}`,
      footnote,
    ]),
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
export function newBookingRequest(input: NewBookingInput, lang: Lang = 'pt'): Email {
  const date = formatDate(input.moveInDate, lang);
  const stay = months(input.durationMonths, lang);
  const when = say(lang, `Entrada a ${date}, por ${stay}.`, `Moving in on ${date}, for ${stay}.`);
  const intro = (student: string, room: string) =>
    say(
      lang,
      `${student} enviou-te uma proposta para o quarto ${room}.`,
      `${student} sent you a request for the room ${room}.`,
    );
  const next = say(
    lang,
    'Vê a proposta e, se te interessar, aceita-a e escolhe o dia da visita',
    "See the request and, if you're interested, accept it and choose the viewing date",
  );
  const message = input.message?.trim() ? truncate(input.message.trim(), 300) : '';
  const title = say(lang, 'Nova proposta de reserva', 'New booking request');
  const footnote = bookingsFootnote(lang);
  return {
    subject: `${title}: ${input.roomTitle}`,
    html: renderLayout({
      lang,
      icon: '&#127968;',
      title,
      paragraphs: [
        greeting(input.landlordName, lang),
        `${intro(strong(input.studentName), strong(input.roomTitle))} ${escapeHtml(when)}`,
        ...(message ? [`«${escapeHtml(message)}»`] : []),
        `${next}.`,
      ],
      button: say(lang, 'Ver proposta', 'See request'),
      link: input.link,
      footnote,
    }),
    text: plain([
      greetingText(input.landlordName, lang),
      `${intro(input.studentName, input.roomTitle)} ${when}`,
      message && `«${message}»`,
      `${next}:\n${input.link}`,
      footnote,
    ]),
  };
}

/** Para o estudante: o senhorio apagou o quarto de uma proposta ativa. */
export function roomRemoved(
  input: { studentName: string; title: string; body: string; link: string },
  lang: Lang = 'pt',
): Email {
  const footnote = bookingsFootnote(lang);
  const next = say(
    lang,
    'Há mais quartos à tua espera na Agilyza',
    'There are more rooms waiting for you on Agilyza',
  );
  return {
    subject: input.title,
    html: renderLayout({
      lang,
      icon: '&#128269;',
      title: input.title,
      paragraphs: [greeting(input.studentName, lang), escapeHtml(input.body), `${next}.`],
      button: say(lang, 'Procurar quartos', 'Find rooms'),
      link: input.link,
      footnote,
    }),
    text: plain([
      greetingText(input.studentName, lang),
      input.body,
      `${next}:\n${input.link}`,
      footnote,
    ]),
  };
}

export type BookingDecisionInput = {
  studentName: string;
  landlordName: string;
  roomTitle: string;
  moveInDate: Date;
  status: 'accepted' | 'declined';
  /** Já na língua de quem recebe (`declineReasonText`). */
  declineReason?: string;
  /** Visita marcada ao aceitar (as versões antigas da app não a enviam). */
  visitAt?: Date;
  link: string;
};

const landlordLabel = (name: string, lang: Lang) => name || say(lang, 'O senhorio', 'The landlord');

/** Para o estudante: o senhorio aceitou ou recusou a proposta. */
export function bookingDecision(input: BookingDecisionInput, lang: Lang = 'pt'): Email {
  const footnote = bookingsFootnote(lang);
  if (input.status === 'accepted') {
    const date = formatDate(input.moveInDate, lang);
    const intro = (who: string, room: string) =>
      say(
        lang,
        `${who} aceitou a tua proposta para o quarto ${room}, com entrada a ${date}.`,
        `${who} accepted your request for the room ${room}, moving in on ${date}.`,
      );
    const visit = input.visitAt ? formatVisit(input.visitAt, lang) : '';
    const booked = (when: string) =>
      say(lang, `Visita marcada para ${when}.`, `Viewing booked for ${when}.`);
    const next = say(
      lang,
      'Fala com o senhorio pelas mensagens da app para combinarem a morada e os detalhes',
      'Message the landlord in the app to agree on the address and details',
    );
    const who = landlordLabel(input.landlordName, lang);
    return {
      subject: visit
        ? say(lang, `Proposta aceite: visita ${visit}`, `Request accepted: viewing on ${visit}`)
        : say(lang, 'A tua proposta foi aceite', 'Your request was accepted'),
      html: renderLayout({
        lang,
        icon: '&#127881;',
        title: say(lang, 'Proposta aceite', 'Request accepted'),
        paragraphs: [
          greeting(input.studentName, lang),
          intro(strong(who), strong(input.roomTitle)),
          ...(visit ? [booked(strong(visit))] : []),
          `${next}.`,
        ],
        button: say(lang, 'Ver propostas', 'See requests'),
        link: input.link,
        footnote,
      }),
      text: plain([
        greetingText(input.studentName, lang),
        intro(who, input.roomTitle),
        visit && booked(visit),
        `${next}:\n${input.link}`,
        footnote,
      ]),
    };
  }

  const reason = input.declineReason?.trim() ? truncate(input.declineReason.trim(), 300) : '';
  const declined = (room: string, why: string) =>
    say(
      lang,
      `A tua proposta para o quarto ${room} não foi aceite.${why ? ` Motivo: «${why}»` : ''}`,
      `Your request for the room ${room} wasn't accepted.${why ? ` Reason: «${why}»` : ''}`,
    );
  const next = say(
    lang,
    'Há mais quartos à tua espera na Agilyza',
    'There are more rooms waiting for you on Agilyza',
  );
  return {
    subject: say(lang, 'A tua proposta não foi aceite', "Your request wasn't accepted"),
    html: renderLayout({
      lang,
      icon: '&#128269;',
      title: say(lang, 'Proposta recusada', 'Request declined'),
      paragraphs: [
        greeting(input.studentName, lang),
        declined(strong(input.roomTitle), escapeHtml(reason)),
        `${next}.`,
      ],
      button: say(lang, 'Procurar quartos', 'Find rooms'),
      link: input.link,
      footnote,
    }),
    text: plain([
      greetingText(input.studentName, lang),
      declined(input.roomTitle, reason),
      `${next}:\n${input.link}`,
      footnote,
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
export function visitChanged(input: VisitChangedInput, lang: Lang = 'pt'): Email {
  const who = landlordLabel(input.landlordName, lang);
  const visit = formatVisit(input.visitAt, lang);
  const title = say(lang, 'Nova data da visita', 'New viewing date');
  const intro = (name: string, room: string, when: string) =>
    say(
      lang,
      `${name} marcou a visita ao quarto ${room} para ${when}.`,
      `${name} booked the viewing of the room ${room} for ${when}.`,
    );
  const next = say(
    lang,
    'Se não puderes nesse dia, combina outra data com o senhorio nas mensagens da app',
    "If you can't make it that day, agree on another date with the landlord in the app's messages",
  );
  const footnote = bookingsFootnote(lang);
  return {
    subject: `${title}: ${visit}`,
    html: renderLayout({
      lang,
      icon: '&#128197;',
      title,
      paragraphs: [
        greeting(input.studentName, lang),
        intro(strong(who), strong(input.roomTitle), strong(visit)),
        `${next}.`,
      ],
      button: say(lang, 'Ver propostas', 'See requests'),
      link: input.link,
      footnote,
    }),
    text: plain([
      greetingText(input.studentName, lang),
      intro(who, input.roomTitle, visit),
      `${next}:\n${input.link}`,
      footnote,
    ]),
  };
}

// ---------------------------------------------------------------------------
// Mensagens
// ---------------------------------------------------------------------------

/** `name` e `roomTitle` vazios ficam com um texto genérico. */
export type DigestConversation = { name: string; roomTitle: string; count: number };

const MAX_LISTED = 5;
const unreadLabel = (n: number, lang: Lang) =>
  n === 1
    ? say(lang, '1 mensagem', '1 unread message')
    : say(lang, `${n} mensagens`, `${n} unread messages`);
const conversationsLabel = (n: number, lang: Lang) =>
  n === 1
    ? say(lang, '1 conversa', '1 conversation')
    : say(lang, `${n} conversas`, `${n} conversations`);

/** Resumo diário das mensagens por ler. */
export function unreadDigest(
  input: { name: string; conversations: DigestConversation[]; link: string },
  lang: Lang = 'pt',
): Email {
  const total = input.conversations.reduce((sum, c) => sum + c.count, 0);
  const listed = input.conversations.slice(0, MAX_LISTED).map((c) => ({
    name: c.name || say(lang, 'Alguém', 'Someone'),
    roomTitle: c.roomTitle || say(lang, 'Quarto', 'Room'),
    count: c.count,
  }));
  const rest = input.conversations.length - listed.length;
  const where = conversationsLabel(input.conversations.length, lang);
  const summary = say(lang, `por ler em ${where}:`, `in ${where}:`);
  const unread = unreadLabel(total, lang);
  const more = conversationsLabel(rest, lang);
  const others = rest > 0 ? [say(lang, `e mais ${more}`, `and ${more} more`)] : [];
  const footnote = messagesFootnote(lang);

  return {
    subject: say(lang, `Tens ${unread} por ler`, `You have ${unread}`),
    html: renderLayout({
      lang,
      icon: '&#128172;',
      title: say(lang, 'Mensagens por ler', 'Unread messages'),
      paragraphs: [
        greeting(input.name, lang),
        `${say(lang, 'Tens', 'You have')} ${strong(unread)} ${summary}`,
        [
          ...listed.map((c) => `${strong(c.name)} · ${escapeHtml(c.roomTitle)} (${c.count})`),
          ...others,
        ].join('<br>'),
      ],
      button: say(lang, 'Abrir mensagens', 'Open messages'),
      link: input.link,
      footnote,
    }),
    text: plain([
      greetingText(input.name, lang),
      `${say(lang, 'Tens', 'You have')} ${unread} ${summary}\n${[...listed.map((c) => `${c.name} · ${c.roomTitle} (${c.count})`), ...others].join('\n')}`,
      `${say(lang, 'Abre as mensagens na app', 'Open your messages in the app')}:\n${input.link}`,
      footnote,
    ]),
  };
}
