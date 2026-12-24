import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';
import { DURATION_OPTIONS } from '@/features/bookings/schemas';
import { roomTypeSchema } from '@/features/rooms/schemas';
import { t } from '@/i18n';

const tsDate = z
  .instanceof(Timestamp)
  .transform((t) => t.toDate())
  .catch(() => new Date());

const startOfToday = () => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
};

/** O que o estudante procura, em `studentPreferences/{uid}` (só ele lê). */
export const preferencesSchema = z.object({
  city: z.string(),
  maxBudget: z.number(),
  moveInDate: tsDate,
  durationMonths: z.number().catch(6),
  roomTypes: z.array(roomTypeSchema).catch([]),
  privateBathroom: z.boolean().catch(false),
  billsIncluded: z.boolean().catch(false),
  furnished: z.boolean().catch(false),
  /** Aparecer aos senhorios em "Estudantes compatíveis". */
  discoverable: z.boolean().catch(false),
});
export type Preferences = z.infer<typeof preferencesSchema>;

/** Formulário "O que procuro" (o orçamento é texto enquanto se escreve). */
export const preferencesFormSchema = z.object({
  city: z.string().trim().min(2, t('Indique a cidade')).max(80, t('Máximo 80 caracteres')),
  maxBudget: z
    .string()
    .trim()
    .regex(/^\d+$/, t('Indique o valor em euros'))
    .refine((v) => Number(v) >= 50, t('Mínimo 50 €'))
    .refine((v) => Number(v) <= 5000, t('Máximo 5000 €')),
  moveInDate: z.date().refine((d) => d.getTime() >= startOfToday().getTime(), {
    message: t('A data de entrada não pode ser no passado'),
  }),
  durationMonths: z.number().refine((v) => (DURATION_OPTIONS as readonly number[]).includes(v), {
    message: t('Selecione uma duração válida'),
  }),
  roomTypes: z.array(roomTypeSchema),
  privateBathroom: z.boolean(),
  billsIncluded: z.boolean(),
  furnished: z.boolean(),
  discoverable: z.boolean(),
});
export type PreferencesForm = z.infer<typeof preferencesFormSchema>;

const reasonsSchema = z.array(z.object({ ok: z.boolean(), label: z.string() })).catch([]);

export const matchStatusSchema = z.enum([
  'interested',
  'invited',
  'matched',
  'declined',
  'withdrawn',
]);
export type MatchStatus = z.infer<typeof matchStatusSchema>;

/** Interesse dos dois lados, em `matches/{roomId}_{studentId}` (escrito pelo servidor). */
export const matchSchema = z.object({
  id: z.string(),
  roomId: z.string(),
  room: z.object({
    title: z.string(),
    area: z.string(),
    pricePerMonth: z.number(),
    photo: z.string().catch(''),
  }),
  landlordId: z.string(),
  landlordName: z.string().catch(''),
  studentId: z.string(),
  student: z.object({
    name: z.string().catch(''),
    university: z.string().catch(''),
    photoURL: z.string().nullable().catch(null),
  }),
  status: matchStatusSchema,
  score: z.number().nullable().catch(null),
  reasons: reasonsSchema,
  updatedAt: tsDate,
});
export type Match = z.infer<typeof matchSchema>;

/** Estudante sugerido a um senhorio (sem orçamento, contacto nem foto). */
export const candidateSchema = z.object({
  studentId: z.string(),
  name: z.string().catch(''),
  university: z.string().catch(''),
  score: z.number(),
  reasons: reasonsSchema,
});
export type Candidate = z.infer<typeof candidateSchema>;
