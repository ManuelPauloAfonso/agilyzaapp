import { t } from '@/i18n';

/**
 * Hobbies do perfil do estudante e dos moradores de uma casa. Os predefinidos
 * guardam-se pela chave; os escritos à mão guardam-se como texto, na mesma lista
 * (como as regras da casa). A lista comum é o que permite compará-los.
 */
export const hobbyPresets = {
  music: t('Música'),
  sports: t('Desporto'),
  football: t('Futebol'),
  gym: t('Ginásio'),
  running: t('Corrida'),
  hiking: t('Caminhadas'),
  cooking: t('Cozinhar'),
  reading: t('Leitura'),
  movies: t('Filmes e séries'),
  gaming: t('Videojogos'),
  board_games: t('Jogos de tabuleiro'),
  travel: t('Viagens'),
  photography: t('Fotografia'),
  art: t('Arte'),
  dance: t('Dança'),
  animals: t('Animais'),
} as const;

export type HobbyPreset = keyof typeof hobbyPresets;

export const HOBBY_MAX_LENGTH = 30;
export const MAX_HOBBIES = 10;

const KEYS = Object.keys(hobbyPresets) as HobbyPreset[];

export const isHobbyPreset = (hobby: string): hobby is HobbyPreset =>
  (KEYS as string[]).includes(hobby);

/** Texto a mostrar: o nome do predefinido ou o que a pessoa escreveu. */
export const hobbyLabel = (hobby: string): string =>
  isHobbyPreset(hobby) ? hobbyPresets[hobby] : hobby;

/** Sem acentos nem maiúsculas, para comparar textos escritos à mão. */
export const normalizeText = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/** Tem um email, um link ou um número de telefone. */
export const hasContact = (text: string): boolean =>
  /@|https?:|www\./i.test(text) || /\d{7,}/.test(text.replace(/[\s().+-]/g, ''));

export function toggleHobby(hobbies: string[], hobby: string): string[] {
  if (hobbies.includes(hobby)) return hobbies.filter((h) => h !== hobby);
  return hobbies.length >= MAX_HOBBIES ? hobbies : [...hobbies, hobby];
}

/**
 * Junta um hobby escrito à mão. Igual a um predefinido, escolhe esse; vazio,
 * repetido, com um contacto ou acima do limite, não muda nada.
 */
export function addHobby(hobbies: string[], text: string): string[] {
  const hobby = text
    .trim()
    .replace(/[\s|]+/g, ' ')
    .slice(0, HOBBY_MAX_LENGTH)
    .trim();
  if (!hobby || hasContact(hobby) || hobbies.length >= MAX_HOBBIES) return hobbies;
  const key = normalizeText(hobby);
  if (hobbies.some((h) => normalizeText(hobbyLabel(h)) === key)) return hobbies;
  const preset = KEYS.find((k) => normalizeText(hobbyPresets[k]) === key);
  return [...hobbies, preset ?? hobby];
}

/** Hobbies da primeira lista que também estão na segunda. */
export function commonHobbies(mine: string[], others: string[]): string[] {
  const set = new Set(others.map((h) => normalizeText(hobbyLabel(h))));
  return mine.filter((h) => set.has(normalizeText(hobbyLabel(h))));
}
