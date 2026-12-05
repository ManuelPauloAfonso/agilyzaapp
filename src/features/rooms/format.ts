import { imageUrl } from '@/lib/cloudinary';
import type { RoomPhoto, RoomRule, RoomType } from './schemas';

const currency = new Intl.NumberFormat('pt-PT', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});

export function formatPrice(value: number): string {
  return `${currency.format(value)}/mês`;
}

export function formatAvailableFrom(date: Date | string): string {
  // No SSR da web o `Date` pode chegar como string (ISO) — normalizar.
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
}

export const roomTypeLabels: Record<RoomType, string> = {
  single: 'Quarto individual',
  double: 'Quarto duplo',
  studio: 'Estúdio',
  t1: 'T1',
};

export const roomRuleLabels: Record<RoomRule, string> = {
  smoking: 'Fumadores',
  pets: 'Animais',
  visits: 'Visitas',
};

export function bathroomLabel(privateBathroom: boolean): string {
  return privateBathroom ? 'WC privativo' : 'WC partilhado';
}

export function floorLabel(floor: number): string {
  if (floor === 0) return 'Rés-do-chão';
  return `${floor}.º andar`;
}

/**
 * URL a usar numa imagem. Fotos do Cloudinary usam transformações (`thumb` ou
 * `full`); fotos antigas (seed) usam o URL tal como está guardado.
 */
export function photoSource(
  photo: RoomPhoto | undefined,
  variant: 'thumb' | 'full' = 'thumb',
): string | null {
  if (!photo) return null;
  return photo.publicId ? imageUrl(photo.publicId, variant) : photo.url;
}
