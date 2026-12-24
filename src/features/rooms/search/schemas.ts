import { z } from 'zod';
import { t } from '@/i18n';

import { type Room, roomTypeSchema } from '../schemas';

export const sortSchema = z.enum(['recent', 'price_asc', 'price_desc']);
export type SortKey = z.infer<typeof sortSchema>;

const optionalPrice = z.preprocess((value) => {
  if (value === '' || value == null) return undefined;
  if (typeof value === 'string') {
    const parsed = Number(value.replace(',', '.'));
    return Number.isNaN(parsed) ? value : parsed;
  }
  return value;
}, z
  .number()
  .min(0, t('O preço não pode ser negativo.'))
  .max(10000, t('O preço máximo é 10 000 €.'))
  .optional());

/** Preço individual (usado também para validar parâmetros de rota um a um). */
export const priceFilterSchema = optionalPrice;

export const searchFiltersSchema = z
  .object({
    city: z.string().trim().min(1).max(80).optional(),
    minPrice: optionalPrice,
    maxPrice: optionalPrice,
    roomType: roomTypeSchema.optional(),
    furnished: z.boolean().optional(),
    privateBathroom: z.boolean().optional(),
    billsIncluded: z.boolean().optional(),
    availableFrom: z.date().optional(),
    sort: sortSchema.optional(),
  })
  .refine(
    (filters) =>
      filters.minPrice == null || filters.maxPrice == null || filters.minPrice <= filters.maxPrice,
    {
      message: t('O preço máximo deve ser igual ou superior ao mínimo.'),
      path: ['maxPrice'],
    },
  );

export type SearchFilters = z.infer<typeof searchFiltersSchema>;

/** Normaliza texto para pesquisa sem acentos e sem distinção de maiúsculas. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** `YYYY-MM-DD` no fuso local, para comparar datas sem horas. */
export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function matchesTextQuery(
  room: Pick<Room, 'title' | 'city' | 'area'>,
  query: string,
): boolean {
  const terms = normalizeText(query)
    .split(/\s+/)
    .filter((term) => term.length > 0);
  if (terms.length === 0) return true;

  const haystack = normalizeText(`${room.title} ${room.city} ${room.area}`);
  return terms.every((term) => haystack.includes(term));
}

/**
 * Filtragem no cliente. O Firestore só filtra por status/cidade e ordena;
 * preço, tipo, comodidades e data são aplicados aqui.
 */
export function filterRooms(rooms: Room[], filters: SearchFilters, query = ''): Room[] {
  const availableUntil = filters.availableFrom ? toDateKey(filters.availableFrom) : undefined;

  return rooms.filter((room) => {
    if (!matchesTextQuery(room, query)) return false;
    if (filters.city && room.city !== filters.city) return false;
    if (filters.minPrice != null && room.pricePerMonth < filters.minPrice) return false;
    if (filters.maxPrice != null && room.pricePerMonth > filters.maxPrice) return false;
    if (filters.roomType && room.roomType !== filters.roomType) return false;
    if (filters.furnished && !room.furnished) return false;
    if (filters.privateBathroom && !room.privateBathroom) return false;
    if (filters.billsIncluded && !room.billsIncluded) return false;
    if (availableUntil && toDateKey(room.availableFrom) > availableUntil) return false;
    return true;
  });
}

/** Número de critérios ativos (o preço mín./máx. conta como um só). */
export function countActiveFilters(filters: SearchFilters): number {
  let count = 0;
  if (filters.city) count += 1;
  if (filters.minPrice != null || filters.maxPrice != null) count += 1;
  if (filters.roomType) count += 1;
  if (filters.furnished) count += 1;
  if (filters.privateBathroom) count += 1;
  if (filters.billsIncluded) count += 1;
  if (filters.availableFrom) count += 1;
  return count;
}
