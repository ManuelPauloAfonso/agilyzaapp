import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { roomRemovedText } from './inbox-text';
import {
  bookingDecision,
  confirmNewEmail,
  newBookingRequest,
  passwordReset,
  renderLayout,
  roomRemoved,
  strong,
  unreadDigest,
  verifyEmail,
  visitChanged,
} from './templates';

const emailIcon = (name: string) =>
  `<img src="https://agilyza.pt/email/icones/${name}.png" width="36" height="36" alt="" style="display:inline-block;vertical-align:middle;border:0;width:36px;height:36px;">`;

const read = (name: string) => readFileSync(join(__dirname, '..', 'emails', name), 'utf8');

// O layout dos emails novos tem de ser exatamente o dos modelos de conta.
test('layout.html reproduz confirmar-email.html', () => {
  const html = renderLayout({
    icon: emailIcon('mail-check'),
    title: 'Confirma o teu email',
    paragraphs: [
      'Olá,',
      `Bem-vindo à Agilyza! Só falta confirmares que ${strong('X').replace('X', '%EMAIL%')} é o teu email. Carrega no botão abaixo para ativares a tua conta.`,
    ],
    button: 'Confirmar email',
    link: '%LINK%',
    footnote: 'Se não criaste uma conta na Agilyza, ignora este email.',
  });
  assert.equal(html, read('confirmar-email.html'));
});

test('layout.html reproduz redefinir-palavra-passe.html', () => {
  const html = renderLayout({
    icon: emailIcon('key-round'),
    title: 'Redefinir palavra-passe',
    paragraphs: [
      'Olá,',
      'Recebemos um pedido para redefinir a palavra-passe da conta <strong style="color:#0f172a;">%EMAIL%</strong>. Carrega no botão abaixo para escolheres uma nova.',
    ],
    button: 'Redefinir palavra-passe',
    link: '%LINK%',
    footnote:
      'Se não pediste esta alteração, ignora este email. A tua palavra-passe continua igual.',
  });
  assert.equal(html, read('redefinir-palavra-passe.html'));
});

test('modelos de conta preenchem e escapam email e link', () => {
  const email = verifyEmail('a&b@x.pt', 'https://x.pt/?a=1&b=2');
  assert.ok(email.html.includes('a&amp;b@x.pt'));
  assert.ok(email.html.includes('href="https://x.pt/?a=1&amp;b=2"'));
  assert.ok(!email.html.includes('%'.concat('LINK%')));
  assert.ok(!passwordReset('a@x.pt', 'https://x.pt').html.includes('%EMAIL%'));
});

test('dados do utilizador são escapados nos emails novos', () => {
  const email = newBookingRequest({
    landlordName: 'Rui',
    studentName: '<script>',
    roomTitle: 'Quarto "T1"',
    moveInDate: new Date('2027-02-01T12:00:00Z'),
    durationMonths: 6,
    message: 'Olá <b>',
    link: 'https://agilyza.pt/app/reserva/a',
  });
  assert.ok(!email.html.includes('<script>'));
  assert.ok(email.html.includes('&lt;script&gt;'));
  assert.ok(email.html.includes('1 de fevereiro de 2027'));
  assert.ok(email.html.includes('6 meses'));
  assert.ok(!/%[A-Z_]+%/.test(email.html));
});

test('recusa mostra o motivo; resumo soma as mensagens', () => {
  const declined = bookingDecision({
    studentName: 'Ana',
    landlordName: 'Rui',
    roomTitle: 'Quarto',
    moveInDate: new Date(),
    status: 'declined',
    declineReason: 'Já arrendado',
    link: 'https://x.pt',
  });
  assert.ok(declined.text.includes('Motivo: «Já arrendado»'));

  const digest = unreadDigest({
    name: 'Ana',
    conversations: [
      { name: 'Rui', roomTitle: 'Quarto A', count: 3 },
      { name: 'Eva', roomTitle: 'Quarto B', count: 1 },
    ],
    link: 'https://x.pt',
  });
  assert.equal(digest.subject, 'Tens 4 mensagens por ler');
  assert.ok(digest.text.includes('em 2 conversas'));
});

test('emails em inglês não têm português', () => {
  const link = 'https://agilyza.pt/app/x';
  const moveInDate = new Date('2027-02-01T12:00:00Z');
  const visitAt = new Date('2027-01-09T15:00:00Z');
  const people = { studentName: 'Ana', landlordName: 'Rui', roomTitle: 'Arroios', link };
  const emails = [
    verifyEmail('a@x.pt', link, 'en'),
    passwordReset('a@x.pt', link, 'en'),
    confirmNewEmail('a@x.pt', link, 'en'),
    newBookingRequest({ ...people, moveInDate, durationMonths: 9 }, 'en'),
    bookingDecision({ ...people, moveInDate, visitAt, status: 'accepted' }, 'en'),
    bookingDecision({ ...people, moveInDate, status: 'declined' }, 'en'),
    visitChanged({ ...people, visitAt }, 'en'),
    roomRemoved({ studentName: 'Ana', ...roomRemovedText('Arroios', true, 'en'), link }, 'en'),
    unreadDigest(
      { name: 'Ana', conversations: [{ name: '', roomTitle: '', count: 2 }], link },
      'en',
    ),
  ];
  for (const { subject, html, text } of emails) {
    const visible = html.replace(/<style>[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '');
    assert.doesNotMatch(subject + visible + text, /[ãçõáéíóúâêà]|Olá|quarto|proposta|pt-PT/i);
    assert.ok(html.includes('<html lang="en">'));
  }
  assert.equal(emails[4].subject, 'Request accepted: viewing on Saturday 9 January at 15:00');
});
