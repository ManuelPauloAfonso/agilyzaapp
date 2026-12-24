/** Textos do match (sem Firebase, para os testes). */

import { type Lang, say } from './lang';

const who = (name: string, fallback: string) => name.trim() || fallback;

export function interestPush(studentName: string, roomTitle: string, lang: Lang = 'pt') {
  const name = who(studentName, say(lang, 'Um estudante', 'A student'));
  const body = say(
    lang,
    `${name} tem interesse em ${roomTitle}.`,
    `${name} is interested in ${roomTitle}.`,
  );
  return {
    title: say(lang, 'Novo interessado no quarto', 'Someone is interested in your room'),
    body,
    fullBody: `${body} ${say(
      lang,
      'Se também lhe interessa, convide e a conversa abre logo.',
      "If you're interested too, invite them and the conversation opens straight away.",
    )}`,
  };
}

export function invitePush(landlordName: string, roomTitle: string, lang: Lang = 'pt') {
  const name = who(landlordName, say(lang, 'Um senhorio', 'A landlord'));
  const body = say(
    lang,
    `${name} acha que combinas com ${roomTitle}.`,
    `${name} thinks you'd be a good match for ${roomTitle}.`,
  );
  return {
    title: say(lang, 'Convite para um quarto', 'Invite to a room'),
    body,
    fullBody: `${body} ${say(
      lang,
      'Vê o quarto e, se tiveres interesse, é um match e a conversa abre logo.',
      "Take a look and, if you're interested, it's a match and the conversation opens straight away.",
    )}`,
  };
}

export function matchPush(otherName: string, roomTitle: string, lang: Lang = 'pt') {
  const name = who(otherName, say(lang, 'A outra pessoa', 'The other person'));
  return {
    title: say(lang, 'É um match!', "It's a match!"),
    body: say(
      lang,
      `${name} também tem interesse: ${roomTitle}. A conversa já está aberta.`,
      `${name} is interested too: ${roomTitle}. The conversation is now open.`,
    ),
  };
}

/** Guardada em português; a app traduz ao mostrar (`systemMessageText`). */
export const MATCH_MESSAGE =
  '🎉 É um match! Há interesse dos dois lados. Combinem os detalhes por aqui; a proposta de reserva envia-se na página do quarto.';
