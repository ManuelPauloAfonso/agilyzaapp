/** Regras de quem vive na casa (sem Firebase, para os testes). */

export const QUESTIONS = [
  'tidy',
  'cleaning',
  'chores',
  'sleep',
  'night',
  'schedule',
  'noise',
  'social',
  'visits',
] as const;
export type Question = (typeof QUESTIONS)[number];

const GENDERS = ['female', 'male', 'other'];
const STUDENT_OCCUPATIONS = ['student', 'working_student'];
const MAX_DETAIL = 40;
const MAX_HOBBIES = 10;

type Data = Record<string, unknown> | undefined;

/** O que o anúncio mostra de um residente. Nunca leva nome, foto, contacto nem uid. */
export type PublicResident = {
  gender: string | null;
  age: number | null;
  occupation: string | null;
  detail: string | null;
  hobbies: string[];
};

const oneOf = (value: unknown, allowed: string[]): string | null =>
  typeof value === 'string' && allowed.includes(value) ? value : null;

const adultAge = (value: unknown): number | null =>
  Number.isInteger(value) && (value as number) >= 18 && (value as number) <= 99
    ? (value as number)
    : null;

/** Tem um email, um link ou um número de telefone. */
const hasContact = (text: string) =>
  /@|https?:|www\./i.test(text) || /\d{7,}/.test(text.replace(/[\s().+-]/g, ''));

const shortText = (value: unknown, max: number): string | null => {
  if (typeof value !== 'string') return null;
  const text = value.trim().replace(/\s+/g, ' ').slice(0, max).trim();
  return text && !hasContact(text) ? text : null;
};

const hobbyList = (value: unknown): string[] =>
  Array.isArray(value) ? value.flatMap((h) => shortText(h, 30) ?? []).slice(0, MAX_HOBBIES) : [];

/** Perfil público a partir da conta (`users`) e do perfil de colega de casa. */
export const publicResident = (user: Data, profile: Data): PublicResident => ({
  gender: oneOf(profile?.gender, GENDERS),
  age: adultAge(profile?.age),
  occupation: oneOf(profile?.occupation, STUDENT_OCCUPATIONS) ?? 'student',
  detail: shortText(user?.course, MAX_DETAIL),
  hobbies: hobbyList(user?.hobbies),
});

/** Dados sugeridos pelo senhorio: só os campos previstos, por confirmar. */
export const cleanSuggestion = (value: unknown): PublicResident => {
  const data = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  return {
    gender: oneOf(data.gender, GENDERS),
    age: adultAge(data.age),
    occupation: oneOf(data.occupation, STUDENT_OCCUPATIONS),
    detail: shortText(data.detail, MAX_DETAIL),
    hobbies: hobbyList(data.hobbies),
  };
};

/** Respostas válidas (0 a 2) às perguntas que existem. */
export const cleanAnswers = (value: unknown): Partial<Record<Question, number>> => {
  const data = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  return Object.fromEntries(
    QUESTIONS.filter((q) => [0, 1, 2].includes(data[q] as number)).map((q) => [q, data[q]]),
  );
};

/** Um residente para comparar: `key` é a do anúncio, nunca o uid. */
export type HousePerson = { key: string; answers: unknown };

/** O match com cada residente: só os temas, nunca as respostas. */
export const comparePeople = (mine: Data, house: HousePerson[]) =>
  house.map(({ key, answers }) => {
    const clean = cleanAnswers(answers);
    return { key, known: Object.keys(clean).length > 0, ...compareHabits(mine, [clean]) };
  });

/**
 * Compara os hábitos de quem procura com os de cada residente. Respostas de 0 a 2:
 * todos iguais, é um hábito parecido; alguém no extremo oposto, pode exigir
 * adaptação; o meio-termo não se destaca.
 */
export function compareHabits(mine: Data, house: Data[]) {
  const same: Question[] = [];
  const adapt: Question[] = [];
  for (const question of QUESTIONS) {
    const answer = mine?.[question];
    const others = house.map((a) => a?.[question]).filter((v) => typeof v === 'number');
    if (typeof answer !== 'number' || others.length === 0) continue;
    const distance = Math.max(...others.map((v) => Math.abs(v - answer)));
    if (distance === 0) same.push(question);
    else if (distance >= 2) adapt.push(question);
  }
  return { same, adapt };
}

const words = (text: string): string[] =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** Mínimo de letras: evita percorrer todos os estudantes letra a letra. */
export const MIN_SEARCH = 3;
export const isSearchable = (text: string) => words(text).join('').length >= MIN_SEARCH;

/** "joao ped" encontra "João Pedro Silva": cada palavra começa uma do nome. */
export const matchesName = (name: string, search: string): boolean => {
  const parts = words(name);
  return words(search).every((w) => parts.some((p) => p.startsWith(w)));
};
