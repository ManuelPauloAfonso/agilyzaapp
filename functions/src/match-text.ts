/** Textos do match (sem Firebase, para os testes). */

const who = (name: string, fallback: string) => name.trim() || fallback;

export const interestPush = (studentName: string, roomTitle: string) => ({
  title: 'Novo interessado no quarto',
  body: `${who(studentName, 'Um estudante')} tem interesse em ${roomTitle}.`,
  fullBody: `${who(studentName, 'Um estudante')} tem interesse em ${roomTitle}. Se também lhe interessa, convide e a conversa abre logo.`,
});

export const invitePush = (landlordName: string, roomTitle: string) => ({
  title: 'Convite para um quarto',
  body: `${who(landlordName, 'Um senhorio')} acha que combinas com ${roomTitle}.`,
  fullBody: `${who(landlordName, 'Um senhorio')} acha que combinas com ${roomTitle}. Vê o quarto e, se tiveres interesse, é um match e a conversa abre logo.`,
});

export const matchPush = (otherName: string, roomTitle: string) => ({
  title: 'É um match!',
  body: `${who(otherName, 'A outra pessoa')} também tem interesse: ${roomTitle}. A conversa já está aberta.`,
});

export const MATCH_MESSAGE =
  '🎉 É um match! Há interesse dos dois lados. Combinem os detalhes por aqui; a proposta de reserva envia-se na página do quarto.';
