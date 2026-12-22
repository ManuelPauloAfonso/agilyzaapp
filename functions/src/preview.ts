import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { appLink } from './config';
import * as t from './templates';

/** `npm run preview`: escreve todos os emails em `preview/` para ver no browser. */
const out = join(__dirname, '..', 'preview');
mkdirSync(out, { recursive: true });

const link =
  'https://agyliza-app.firebaseapp.com/__/auth/action?mode=verifyEmail&oobCode=EXEMPLO&lang=pt-PT';
const moveInDate = new Date('2027-02-01T12:00:00Z');
const emails: Record<string, t.Email> = {
  'confirmar-email': t.verifyEmail('ana.silva@exemplo.pt', link),
  'redefinir-palavra-passe': t.passwordReset('ana.silva@exemplo.pt', link),
  'confirmar-novo-email': t.confirmNewEmail('ana.nova@exemplo.pt', link),
  'novo-pedido': t.newBookingRequest({
    landlordName: 'Rui',
    studentName: 'Ana Silva',
    roomTitle: 'Quarto luminoso em Arroios',
    moveInDate,
    durationMonths: 9,
    message: 'Olá! Sou estudante de Erasmus na NOVA e gostava muito de ficar com o quarto.',
    link: appLink('/requests/quarto1_ana'),
  }),
  'pedido-aceite': t.bookingDecision({
    studentName: 'Ana',
    landlordName: 'Rui',
    roomTitle: 'Quarto luminoso em Arroios',
    moveInDate,
    status: 'accepted',
    link: appLink('/my-bookings'),
  }),
  'pedido-recusado': t.bookingDecision({
    studentName: 'Ana',
    landlordName: 'Rui',
    roomTitle: 'Quarto luminoso em Arroios',
    moveInDate,
    status: 'declined',
    declineReason: 'O quarto já ficou reservado.',
    link: appLink('/'),
  }),
  'mensagens-por-ler': t.unreadDigest({
    name: 'Ana',
    conversations: [
      { name: 'Rui Costa', roomTitle: 'Quarto luminoso em Arroios', count: 3 },
      { name: 'Marta', roomTitle: 'T1 perto do Técnico', count: 1 },
    ],
    link: appLink('/messages'),
  }),
};

for (const [name, email] of Object.entries(emails)) {
  writeFileSync(join(out, `${name}.html`), email.html);
  writeFileSync(join(out, `${name}.txt`), `${email.subject}\n\n${email.text}\n`);
}
console.log(`${Object.keys(emails).length} emails em ${out}`);
