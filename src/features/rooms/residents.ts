import { z } from 'zod';
import { commonHobbies, hasContact, normalizeText } from '@/features/hobbies/hobbies';
import { t } from '@/i18n';

/**
 * Quem já vive na casa. Perfis anónimos: nunca levam nome, foto, contacto nem uid, e
 * só se guardam com a autorização da pessoa. O anúncio é público, por isso estes
 * dados também são.
 *
 * - `rooms.residents`: pessoas sem conta, escritas pelo senhorio;
 *   Os hábitos delas ficam em `residentHabits`, privados;
 * - `rooms.linkedResidents`: estudantes com conta que confirmaram. Só o servidor
 *   escreve (`functions/src/roommates.ts`).
 */

export const MAX_RESIDENTS = 10;
export const MIN_RESIDENT_AGE = 18;
export const MAX_RESIDENT_AGE = 99;
export const OCCUPATION_MAX_LENGTH = 40;

export const genderLabels = {
  female: t('Mulher'),
  male: t('Homem'),
  other: t('Outro género'),
} as const;
export type Gender = keyof typeof genderLabels;

export const occupationPresets = {
  student: t('Estudante'),
  working_student: t('Trabalhador-estudante'),
  worker: t('Trabalha'),
  retired: t('Reformado'),
} as const;
export type OccupationPreset = keyof typeof occupationPresets;

export const isOccupationPreset = (value: string): value is OccupationPreset =>
  Object.hasOwn(occupationPresets, value);

export const occupationLabel = (value: string): string =>
  isOccupationPreset(value) ? occupationPresets[value] : value;

const genderSchema = z.enum(['female', 'male', 'other']);

/** Morador válido para guardar. O zod tira qualquer campo que não esteja aqui. */
export const residentSchema = z.object({
  /** Ao acaso, só para ligar o cartão ao match. `null` nos anúncios antigos. */
  key: z.string().min(1).max(12).nullable(),
  gender: genderSchema.nullable(),
  age: z.number().int().min(MIN_RESIDENT_AGE).max(MAX_RESIDENT_AGE).nullable(),
  occupation: z.string().min(1).max(OCCUPATION_MAX_LENGTH).nullable(),
  /** Curso de quem estuda, profissão de quem trabalha. */
  detail: z.string().min(1).max(OCCUPATION_MAX_LENGTH).nullable(),
  hobbies: z.array(z.string().min(1)).max(10),
  /** "Esta pessoa autorizou mostrar estes dados". */
  consent: z.literal(true),
});
export type Resident = z.infer<typeof residentSchema>;

/** Separa os hobbies de um morador (o Firestore não aceita listas dentro de listas). */
const HOBBY_SEPARATOR = '|';

/**
 * Como fica no Firestore: uma lista por campo, na ordem dos moradores, com '' e 0
 * no que não se sabe. É o que permite às regras validar todos de uma vez. Só leva
 * os campos previstos.
 */
export const encodeResidents = (residents: Resident[]) => ({
  keys: residents.map((r) => r.key ?? ''),
  genders: residents.map((r) => r.gender ?? ''),
  ages: residents.map((r) => r.age ?? 0),
  occupations: residents.map((r) => r.occupation ?? ''),
  details: residents.map((r) => r.detail ?? ''),
  hobbies: residents.map((r) => r.hobbies.join(HOBBY_SEPARATOR)),
  consent: true,
});

const stored = z.object({
  keys: z.array(z.unknown()).catch([]),
  genders: z.array(z.unknown()),
  ages: z.array(z.unknown()).catch([]),
  occupations: z.array(z.unknown()).catch([]),
  details: z.array(z.unknown()).catch([]),
  hobbies: z.array(z.unknown()).catch([]),
  consent: z.literal(true),
});

/**
 * Moradores de um anúncio. Sem autorização, ou num anúncio antigo, não há nenhum;
 * um campo em falta ou estranho fica vazio e não se mostra.
 */
export const storedResidentsSchema = z
  .unknown()
  .optional()
  .transform((value): Resident[] => {
    const parsed = stored.safeParse(value);
    if (!parsed.success) return [];
    const { keys, genders, ages, occupations, details, hobbies } = parsed.data;
    const { key, gender, age, occupation, detail } = residentSchema.shape;
    return genders.slice(0, MAX_RESIDENTS).map((item, i) => ({
      key: key.catch(null).parse(keys[i]),
      gender: gender.catch(null).parse(item),
      age: age.catch(null).parse(ages[i]),
      occupation: occupation.catch(null).parse(occupations[i]),
      detail: detail.catch(null).parse(details[i]),
      hobbies: String(hobbies[i] ?? '')
        .split(HOBBY_SEPARATOR)
        .filter(Boolean),
      consent: true,
    }));
  });

/** Residente com conta, como o servidor o publica. */
export const linkedResidentSchema = z
  .object({
    key: residentSchema.shape.key.catch(null),
    gender: residentSchema.shape.gender.catch(null),
    age: residentSchema.shape.age.catch(null),
    occupation: residentSchema.shape.occupation.catch(null),
    detail: residentSchema.shape.detail.catch(null),
    hobbies: residentSchema.shape.hobbies.catch([]),
  })
  .transform((r): Resident => ({ ...r, consent: true }));

/** "Estudante de Economia", "Enfermeira" ou só "Trabalha". */
export function occupationText({ occupation, detail }: Resident): string | null {
  if (!occupation) return detail;
  const label = occupationLabel(occupation);
  if (!detail) return label;
  if (occupation === 'student') return t('Estudante de {{course}}', { course: detail });
  if (occupation === 'worker') return detail;
  return `${label} · ${detail}`;
}

/** "Mulher · 22 anos", só com o que se sabe. */
export function residentTitle({ gender, age }: Resident): string {
  const parts = [
    gender ? genderLabels[gender] : null,
    age != null ? t('{{age}} anos', { age }) : null,
  ].filter((part) => part !== null);
  return parts.join(' · ') || t('Residente');
}

export const newResidentKey = (): string => Math.random().toString(36).slice(2, 10).padEnd(8, '0');

export const residentsLabel = (count: number): string =>
  count === 1 ? t('1 pessoa vive aqui') : t('{{count}} pessoas vivem aqui', { count });

// --- Formulário -------------------------------------------------------------

/** Residente que está a ser escrito. */
export type ResidentDraft = {
  gender: Gender | null;
  age: string;
  occupation: string;
  detail: string;
  hobbies: string[];
  hobbyText: string;
  consent: boolean;
};

export const emptyResidentDraft = (): ResidentDraft => ({
  gender: null,
  age: '',
  occupation: '',
  detail: '',
  hobbies: [],
  hobbyText: '',
  consent: false,
});

/** Ao editar, a autorização volta a ser pedida: os dados vão mudar. */
export const residentToDraft = (resident: Resident): ResidentDraft => ({
  gender: resident.gender,
  age: resident.age != null ? String(resident.age) : '',
  // Antes desta versão, a profissão escrita ficava em `occupation`.
  ...(resident.occupation && !isOccupationPreset(resident.occupation)
    ? { occupation: 'worker', detail: resident.occupation }
    : { occupation: resident.occupation ?? '', detail: resident.detail ?? '' }),
  hobbies: resident.hobbies,
  hobbyText: '',
  consent: false,
});

export type ResidentErrors = {
  age?: string;
  detail?: string;
  hobbies?: string;
  empty?: string;
  consent?: string;
};

/** Valida o rascunho. Sem erros devolve o morador, só com os campos previstos. */
export function draftToResident(
  draft: ResidentDraft,
): { resident: Resident; errors: null } | { resident: null; errors: ResidentErrors } {
  const errors: ResidentErrors = {};
  const detail = draft.detail.trim().replace(/\s+/g, ' ');
  const age = draft.age.trim() === '' ? null : Number(draft.age);

  if (age != null && !(age >= MIN_RESIDENT_AGE && age <= MAX_RESIDENT_AGE)) {
    errors.age = t('Só maiores de 18 anos');
  }
  if (hasContact(detail)) errors.detail = t('Não escreva contactos');
  if (hasContact(draft.hobbyText)) errors.hobbies = t('Não escreva contactos');
  if (!draft.gender && age == null && !draft.occupation && !detail && draft.hobbies.length === 0) {
    errors.empty = t('Preencha pelo menos um campo');
  }
  if (!draft.consent) errors.consent = t('Confirme que a pessoa autorizou');
  if (Object.keys(errors).length > 0) return { resident: null, errors };

  return {
    resident: {
      key: null,
      gender: draft.gender,
      age,
      occupation: draft.occupation || null,
      detail: detail || null,
      hobbies: draft.hobbies,
      consent: true,
    },
    errors: null,
  };
}

// --- Compatibilidade --------------------------------------------------------

const isStudent = ({ occupation }: Resident): boolean =>
  occupation === 'student' ||
  occupation === 'working_student' ||
  /^(estudante|student)\b/.test(normalizeText(occupation ?? ''));

/**
 * O que quem está a ver tem em comum com um residente, só com o que o anúncio
 * mostra: hobbies, e se também estuda ou é do mesmo curso. Género e idade não contam.
 */
export function inCommon(
  mine: { hobbies: string[]; course?: string },
  resident: Resident,
): { hobbies: string[]; points: string[] } {
  const course = normalizeText(mine.course ?? '');
  const student = isStudent(resident);
  const sameCourse = student && !!course && normalizeText(resident.detail ?? '') === course;
  return {
    hobbies: commonHobbies(mine.hobbies, resident.hobbies),
    points: sameCourse ? [t('Estuda o mesmo que tu')] : student ? [t('Também estuda')] : [],
  };
}
