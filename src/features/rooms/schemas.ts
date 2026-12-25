import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';
import { t } from '@/i18n';
import { sharesContact } from '@/lib/contact';
import { linkedResidentSchema, storedResidentsSchema } from './residents';

const date = z.instanceof(Timestamp).transform((t) => t.toDate());

export const roomTypeSchema = z.enum(['single', 'double', 'studio', 't1']);
export type RoomType = z.infer<typeof roomTypeSchema>;

export const ownerTypeSchema = z.enum(['individual', 'property_manager']);
export type OwnerType = z.infer<typeof ownerTypeSchema>;

/** Regra da casa: chave predefinida ou texto do senhorio (ver `rules.ts`). */
export const roomRuleSchema = z.string().min(1);

const approxLocationSchema = z.object({
  lat: z.number(),
  lng: z.number(),
});

/**
 * Foto de um quarto:
 * - Firebase Storage: `{ publicId: null, url, thumbUrl }` (versão grande + miniatura);
 * - Cloudinary (antigas): `{ publicId, url }`, transformadas na entrega;
 * - seed: só o URL, normalizado para `{ publicId: null, url, thumbUrl: null }`.
 */
export type RoomPhoto = { publicId: string | null; url: string; thumbUrl: string | null };

export const roomPhotoSchema = z
  .union([
    z.string().url(),
    z.object({
      publicId: z.string().nullable().catch(null),
      url: z.string().url(),
      thumbUrl: z.string().url().nullable().catch(null),
    }),
  ])
  .transform((value): RoomPhoto => {
    if (typeof value === 'string') return { publicId: null, url: value, thumbUrl: null };
    return { publicId: value.publicId, url: value.url, thumbUrl: value.thumbUrl };
  });

/** Último valor de `houseRooms`: "6 ou mais". */
export const MAX_HOUSE_ROOMS = 6;

export const roomSchema = z.object({
  id: z.string(),
  ownerId: z.string(),
  ownerName: z.string(),
  ownerPhotoURL: z.string().url().nullable().catch(null),
  ownerType: ownerTypeSchema,
  title: z.string(),
  description: z.string().nullable().catch(null),
  city: z.string(),
  area: z.string(),
  approxLocation: approxLocationSchema.nullable().catch(null),
  pricePerMonth: z.number().positive(),
  billsIncluded: z.boolean(),
  roomType: roomTypeSchema,
  furnished: z.boolean(),
  privateBathroom: z.boolean(),
  floor: z.number().int(),
  /** Quartos da casa; 6 é "6 ou mais". `null` nos anúncios antigos. */
  houseRooms: z.number().int().min(1).max(MAX_HOUSE_ROOMS).nullable().catch(null),
  availableFrom: date,
  photos: z.array(roomPhotoSchema).catch([]),
  rules: z.array(roomRuleSchema).catch([]),
  /** Quem já vive na casa, sem e com conta: perfis anónimos (ver `residents.ts`). */
  residents: storedResidentsSchema,
  linkedResidents: z.array(linkedResidentSchema).catch([]),
  status: z.enum(['available', 'rented', 'paused']),
  /**
   * Datas já reservadas (pedidos aceites que o senhorio reservou). Mantido pela
   * Cloud Function `onBookingWritten`; sem dados dos estudantes.
   */
  reservedPeriods: z.array(z.object({ start: date, end: date })).catch([]),
  createdAt: date,
});
export type Room = z.infer<typeof roomSchema>;

/** Só há colegas de casa com 2 quartos ou mais. Sem número, vale o que lá estiver. */
export const canHaveResidents = ({ houseRooms }: Pick<Room, 'houseRooms'>): boolean =>
  houseRooms !== 1;

const NO_CONTACT = t('Não escreva contactos: os estudantes falam consigo no chat');

export const roomFormSchema = z.object({
  title: z
    .string()
    .min(10, t('Mínimo 10 caracteres'))
    .max(120, t('Máximo 120 caracteres'))
    .refine((text) => !sharesContact(text), NO_CONTACT),
  description: z
    .string()
    .min(50, t('Escreva pelo menos 50 caracteres'))
    .max(2000, t('Máximo 2000 caracteres'))
    .refine((text) => !sharesContact(text), NO_CONTACT),
  city: z.string().min(2, t('Indique a cidade')),
  area: z.string().min(2, t('Indique a zona')),
  approxLocation: approxLocationSchema,
  pricePerMonth: z.coerce.number().min(50, t('Mínimo 50 €')).max(5000, t('Máximo 5000 €')),
  billsIncluded: z.boolean(),
  roomType: roomTypeSchema,
  furnished: z.boolean(),
  privateBathroom: z.boolean(),
  floor: z.coerce.number().int().min(0, t('Mínimo 0')).max(50, t('Máximo 50')),
  houseRooms: z
    .number()
    .int()
    .min(1)
    .max(MAX_HOUSE_ROOMS)
    .nullable()
    .refine((value): boolean => value !== null, t('Indique quantos quartos tem a casa')),
  availableFrom: z.date(),
  rules: z.array(roomRuleSchema),
});
export type RoomForm = z.infer<typeof roomFormSchema>;
