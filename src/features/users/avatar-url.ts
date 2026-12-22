import { imageUrl } from '@/lib/cloudinary';

import type { UserPhoto } from './schemas';

/**
 * URL da foto de perfil: a do Storage tal como está; a antiga do Cloudinary
 * cortada a 200×200; sem `photo`, o `photoURL` (ex.: foto da conta Google).
 */
export function avatarUrl(
  photo: UserPhoto | null | undefined,
  photoURL?: string | null,
): string | null {
  if (photo) return photo.publicId ? imageUrl(photo.publicId, 'avatar') : photo.url;
  return photoURL ?? null;
}
