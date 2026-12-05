import { type RoomType, roomTypeSchema } from '../schemas';
import {
  priceFilterSchema,
  type SearchFilters,
  type SortKey,
  searchFiltersSchema,
  sortSchema,
  toDateKey,
} from './schemas';

export type SearchRouteParams = {
  q?: string;
  filters?: string;
  city?: string;
  minPrice?: string;
  maxPrice?: string;
  roomType?: string;
  furnished?: string;
  privateBathroom?: string;
  billsIncluded?: string;
  availableFrom?: string;
  sort?: string;
};

export type SearchFilterParams = Record<string, string | undefined>;

export const QUICK_CITIES = ['Évora', 'Lisboa', 'Porto', 'Coimbra'] as const;

const first = (value: string | string[] | undefined): string | undefined => {
  if (Array.isArray(value)) return value[0];
  return value;
};

export function parseQueryParam(value: string | string[] | undefined): string {
  return first(value)?.trim() ?? '';
}

export function parseDateParam(value: string | string[] | undefined): Date | undefined {
  const raw = first(value);
  if (!raw) return undefined;

  const date = new Date(`${raw}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function parseSearchFilters(params: SearchRouteParams): SearchFilters {
  const city = first(params.city)?.trim();
  const roomTypeParsed = roomTypeSchema.safeParse(first(params.roomType));
  const roomType: RoomType | undefined = roomTypeParsed.success ? roomTypeParsed.data : undefined;
  const sortParsed = sortSchema.safeParse(first(params.sort));
  const sort: SortKey | undefined = sortParsed.success ? sortParsed.data : undefined;

  // Cada preço é validado isoladamente: um parâmetro inválido no URL não deve
  // descartar os restantes filtros.
  const minParsed = priceFilterSchema.safeParse(first(params.minPrice));
  const maxParsed = priceFilterSchema.safeParse(first(params.maxPrice));
  const minPrice = minParsed.success ? minParsed.data : undefined;
  let maxPrice = maxParsed.success ? maxParsed.data : undefined;
  if (minPrice != null && maxPrice != null && minPrice > maxPrice) maxPrice = undefined;

  const parsed = searchFiltersSchema.safeParse({
    city: city || undefined,
    minPrice,
    maxPrice,
    roomType,
    furnished: first(params.furnished) === '1' ? true : undefined,
    privateBathroom: first(params.privateBathroom) === '1' ? true : undefined,
    billsIncluded: first(params.billsIncluded) === '1' ? true : undefined,
    availableFrom: parseDateParam(params.availableFrom),
    sort,
  });

  return parsed.success ? parsed.data : {};
}

/** Converte filtros em parâmetros de rota (valores vazios ficam `undefined`). */
export function filtersToParams(filters: SearchFilters): SearchFilterParams {
  return {
    city: filters.city,
    minPrice: filters.minPrice != null ? String(filters.minPrice) : undefined,
    maxPrice: filters.maxPrice != null ? String(filters.maxPrice) : undefined,
    roomType: filters.roomType,
    furnished: filters.furnished ? '1' : undefined,
    privateBathroom: filters.privateBathroom ? '1' : undefined,
    billsIncluded: filters.billsIncluded ? '1' : undefined,
    availableFrom: filters.availableFrom ? toDateKey(filters.availableFrom) : undefined,
    sort: filters.sort && filters.sort !== 'recent' ? filters.sort : undefined,
  };
}
