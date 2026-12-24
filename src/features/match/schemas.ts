import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';

const tsDate = z
  .instanceof(Timestamp)
  .transform((t) => t.toDate())
  .catch(() => new Date());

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
  updatedAt: tsDate,
});
export type Match = z.infer<typeof matchSchema>;
