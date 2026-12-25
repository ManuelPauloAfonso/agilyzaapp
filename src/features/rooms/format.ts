import { locale, t } from '@/i18n';
import { imageUrl } from '@/lib/cloudinary';
import { MAX_HOUSE_ROOMS, type RoomPhoto, type RoomType } from './schemas';

const currency = new Intl.NumberFormat(locale(), {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});

export function formatPrice(value: number): string {
  return t('{{currency}}/mês', { currency: currency.format(value) });
}

export function formatAvailableFrom(date: Date | string): string {
  // No SSR da web o `Date` pode chegar como string (ISO) — normalizar.
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString(locale(), { month: 'long', year: 'numeric' });
}

export const roomTypeLabels: Record<RoomType, string> = {
  single: t('Quarto individual'),
  double: t('Quarto duplo'),
  studio: t('Estúdio'),
  t1: 'T1',
};

export function bathroomLabel(privateBathroom: boolean): string {
  return privateBathroom ? t('WC privativo') : t('WC partilhado');
}

export function floorLabel(floor: number): string {
  if (floor === 0) return t('Rés-do-chão');
  return t('{{floor}}.º andar', { floor });
}

/** "Casa com 3 quartos". */
export function houseRoomsLabel(count: number): string {
  if (count === 1) return t('Casa com 1 quarto');
  if (count >= MAX_HOUSE_ROOMS) return t('Casa com 6 ou mais quartos');
  return t('Casa com {{count}} quartos', { count });
}

/**
 * URL a usar numa imagem. Firebase Storage: a miniatura nos cartões (`thumb`) e a
 * versão grande no detalhe (`full`). Cloudinary (fotos antigas): transformações
 * na entrega. Seed: o URL tal como está guardado.
 */
export function photoSource(
  photo: RoomPhoto | undefined,
  variant: 'thumb' | 'full' = 'thumb',
): string | null {
  if (!photo) return null;
  if (photo.publicId) return imageUrl(photo.publicId, variant);
  return variant === 'thumb' ? (photo.thumbUrl ?? photo.url) : photo.url;
}
