import { z } from 'zod';
import { commonHobbies, hasContact, normalizeText } from '@/features/hobbies/hobbies';
import { t } from '@/i18n';

/**
 * Quem já vive na casa (`rooms.residents`). Perfis anónimos: nunca levam nome,
 * foto, contacto nem uid, e só se guardam com a autorização da pessoa. O anúncio é
 * público, por isso estes dados também são.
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
  gender: genderSchema.nullable(),
  age: z.number().int().min(MIN_RESIDENT_AGE).max(MAX_RESIDENT_AGE).nullable(),
  occupation: z.string().min(1).max(OCCUPATION_MAX_LENGTH).nullable(),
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
  genders: residents.map((r) => r.gender ?? ''),
  ages: residents.map((r) => r.age ?? 0),
  occupations: residents.map((r) => r.occupation ?? ''),
  hobbies: residents.map((r) => r.hobbies.join(HOBBY_SEPARATOR)),
  consent: true,
});

const stored = z.object({
  genders: z.array(z.unknown()),
  ages: z.array(z.unknown()).catch([]),
  occupations: z.array(z.unknown()).catch([]),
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
    const { genders, ages, occupations, hobbies } = parsed.data;
    const { gender, age, occupation } = residentSchema.shape;
    return genders.slice(0, MAX_RESIDENTS).map((item, i) => ({
      gender: gender.catch(null).parse(item),
      age: age.catch(null).parse(ages[i]),
      occupation: occupation.catch(null).parse(occupations[i]),
      hobbies: String(hobbies[i] ?? '')
        .split(HOBBY_SEPARATOR)
        .filter(Boolean),
      consent: true,
    }));
  });

/** "Mulher · 22 anos", só com o que se sabe. */
export function residentTitle({ gender, age }: Resident): string {
  const parts = [
    gender ? genderLabels[gender] : null,
    age != null ? t('{{age}} anos', { age }) : null,
  ].filter((part) => part !== null);
  return parts.join(' · ') || t('Morador');
}

export const residentsLabel = (count: number): string =>
  count === 1 ? t('1 pessoa vive aqui') : t('{{count}} pessoas vivem aqui', { count });

// --- Formulário -------------------------------------------------------------

/** Morador que está a ser escrito. Só passa a morador com `saveResident`. */
export type ResidentDraft = {
  /** Posição do morador em edição; `null` num novo. */
  index: number | null;
  gender: Gender | null;
  age: string;
  occupation: string;
  hobbies: string[];
  hobbyText: string;
  consent: boolean;
};

export const emptyResidentDraft = (): ResidentDraft => ({
  index: null,
  gender: null,
  age: '',
  occupation: '',
  hobbies: [],
  hobbyText: '',
  consent: false,
});

/** Ao editar, a autorização volta a ser pedida: os dados vão mudar. */
export const residentToDraft = (resident: Resident, index: number): ResidentDraft => ({
  index,
  gender: resident.gender,
  age: resident.age != null ? String(resident.age) : '',
  occupation: resident.occupation ?? '',
  hobbies: resident.hobbies,
  hobbyText: '',
  consent: false,
});

export type ResidentErrors = {
  age?: string;
  occupation?: string;
  hobbies?: string;
  empty?: string;
  consent?: string;
};

/** Valida o rascunho. Sem erros devolve o morador, só com os campos previstos. */
export function draftToResident(
  draft: ResidentDraft,
): { resident: Resident; errors: null } | { resident: null; errors: ResidentErrors } {
  const errors: ResidentErrors = {};
  const occupation = draft.occupation.trim().replace(/\s+/g, ' ');
  const age = draft.age.trim() === '' ? null : Number(draft.age);

  if (age != null && !(age >= MIN_RESIDENT_AGE && age <= MAX_RESIDENT_AGE)) {
    errors.age = t('Só maiores de 18 anos');
  }
  if (hasContact(occupation)) errors.occupation = t('Não escreva contactos');
  if (hasContact(draft.hobbyText)) errors.hobbies = t('Não escreva contactos');
  if (!draft.gender && age == null && !occupation && draft.hobbies.length === 0) {
    errors.empty = t('Preencha pelo menos um campo');
  }
  if (!draft.consent) errors.consent = t('Confirme que a pessoa autorizou');
  if (Object.keys(errors).length > 0) return { resident: null, errors };

  return {
    resident: {
      gender: draft.gender,
      age,
      occupation: occupation || null,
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
 * O que o estudante que está a ver tem em comum com a casa, numa frase. Só olha
 * para hobbies e para o facto de serem estudantes; nunca para género ou idade.
 * `null` se não houver nada em comum.
 */
export function commonText(hobbies: string[], residents: Resident[]): string | null {
  const count = commonHobbies(
    hobbies,
    residents.flatMap((r) => r.hobbies),
  ).length;
  const students = residents.some(isStudent);

  if (count === 0) return students ? t('Também vivem estudantes nesta casa') : null;
  if (count === 1) {
    return students
      ? t('Tens 1 hobby em comum com esta casa, e também há estudantes')
      : t('Tens 1 hobby em comum com esta casa');
  }
  return students
    ? t('Tens {{count}} hobbies em comum com esta casa, e também há estudantes', { count })
    : t('Tens {{count}} hobbies em comum com esta casa', { count });
}
