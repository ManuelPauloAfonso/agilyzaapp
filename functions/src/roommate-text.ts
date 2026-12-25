/** Textos de quem vive na casa (sem Firebase, para os testes). */

import { type Lang, say } from './lang';

export function addedPush(landlordName: string, roomTitle: string, lang: Lang = 'pt') {
  const name = landlordName.trim() || say(lang, 'O senhorio', 'The landlord');
  const body = say(
    lang,
    `${name} indicou que vives em ${roomTitle}. Confirma ou recusa.`,
    `${name} says you live in ${roomTitle}. Confirm or decline.`,
  );
  return {
    title: say(lang, 'Vives nesta casa?', 'Do you live here?'),
    body,
    fullBody: `${body} ${say(
      lang,
      'Se confirmares, o anúncio mostra um perfil anónimo, sem nome, foto nem contacto, e quem procura quarto vê em que temas combina contigo.',
      'If you confirm, the listing shows an anonymous profile, with no name, photo or contact, and people looking for a room see which topics you match on.',
    )}`,
  };
}

export function confirmedPush(studentName: string, lang: Lang = 'pt') {
  const name = studentName.trim() || say(lang, 'O estudante', 'The student');
  return {
    title: say(lang, 'Residente confirmado', 'Resident confirmed'),
    body: say(
      lang,
      `${name} confirmou que vive na casa. O perfil anónimo já aparece no anúncio.`,
      `${name} confirmed they live there. The anonymous profile is now on the listing.`,
    ),
  };
}
