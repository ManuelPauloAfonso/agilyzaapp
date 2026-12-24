import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { appLink, authActionLink } from './config';
import { roomRemovedText } from './inbox-text';
import type { Lang } from './lang';
import * as t from './templates';

/** `npm run preview`: escreve todos os emails em `preview/` (os ingleses acabam em `-en`) para ver no browser. */
const out = join(__dirname, '..', 'preview');
mkdirSync(out, { recursive: true });

const link = authActionLink(
  'https://agyliza-app.firebaseapp.com/__/auth/action?mode=verifyEmail&oobCode=EXEMPLO&apiKey=CHAVE',
);
const moveInDate = new Date('2027-02-01T12:00:00Z');
const build = (lang: Lang): Record<string, t.Email> => ({
  'confirmar-email': t.verifyEmail('ana.silva@exemplo.pt', link, lang),
  'redefinir-palavra-passe': t.passwordReset('ana.silva@exemplo.pt', link, lang),
  'confirmar-novo-email': t.confirmNewEmail('ana.nova@exemplo.pt', link, lang),
  'novo-pedido': t.newBookingRequest(
    {
      landlordName: 'Rui',
      studentName: 'Ana Silva',
      roomTitle: 'Quarto luminoso em Arroios',
      moveInDate,
      durationMonths: 9,
      message: 'Olá! Sou estudante de Erasmus na NOVA e gostava muito de ficar com o quarto.',
      link: appLink('/reserva/quarto1_ana'),
    },
    lang,
  ),
  'pedido-aceite': t.bookingDecision(
    {
      studentName: 'Ana',
      landlordName: 'Rui',
      roomTitle: 'Quarto luminoso em Arroios',
      moveInDate,
      status: 'accepted',
      visitAt: new Date('2027-01-09T15:00:00Z'),
      link: appLink('/reserva/quarto1_ana'),
    },
    lang,
  ),
  'visita-alterada': t.visitChanged(
    {
      studentName: 'Ana',
      landlordName: 'Rui',
      roomTitle: 'Quarto luminoso em Arroios',
      visitAt: new Date('2027-01-10T10:30:00Z'),
      link: appLink('/reserva/quarto1_ana'),
    },
    lang,
  ),
  'pedido-recusado': t.bookingDecision(
    {
      studentName: 'Ana',
      landlordName: 'Rui',
      roomTitle: 'Quarto luminoso em Arroios',
      moveInDate,
      status: 'declined',
      declineReason: 'O quarto já ficou reservado.',
      link: appLink('/reserva/quarto1_ana'),
    },
    lang,
  ),
  'quarto-retirado': t.roomRemoved(
    {
      studentName: 'Ana',
      ...roomRemovedText('Quarto luminoso em Arroios', true, lang),
      link: appLink('/reserva/quarto1_ana'),
    },
    lang,
  ),
  'mensagens-por-ler': t.unreadDigest(
    {
      name: 'Ana',
      conversations: [
        { name: 'Rui Costa', roomTitle: 'Quarto luminoso em Arroios', count: 3 },
        { name: 'Marta', roomTitle: 'T1 perto do Técnico', count: 1 },
      ],
      link: appLink('/mensagens'),
    },
    lang,
  ),
});

for (const [lang, suffix] of [
  ['pt', ''],
  ['en', '-en'],
] as const) {
  const emails = build(lang);
  for (const [name, email] of Object.entries(emails)) {
    writeFileSync(join(out, `${name}${suffix}.html`), email.html);
    writeFileSync(join(out, `${name}${suffix}.txt`), `${email.subject}\n\n${email.text}\n`);
  }
  console.log(`${Object.keys(emails).length} emails (${lang}) em ${out}`);
}
