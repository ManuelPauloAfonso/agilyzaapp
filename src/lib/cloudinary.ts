/**
 * Fotos antigas no Cloudinary (só leitura). As fotos novas vão para o Firebase
 * Storage (`storage.ts`); o script `scripts/migrate-images.ts` copia as antigas.
 * Depois da migração este ficheiro e `EXPO_PUBLIC_CLOUDINARY_*` podem sair.
 */

const CLOUD_NAME = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;

export type CloudinaryVariant = 'thumb' | 'full' | 'avatar';

const TRANSFORMATIONS: Record<CloudinaryVariant, string> = {
  // Cartões (Home, Guardados, Os meus quartos).
  thumb: 'w_400,h_300,c_fill,f_auto,q_auto',
  // Detalhe do quarto.
  full: 'w_1200,c_limit,f_auto,q_auto',
  // Foto de perfil (corte quadrado centrado no rosto).
  avatar: 'w_200,h_200,c_fill,g_face,f_auto,q_auto',
};

/** URL de entrega otimizada para um `public_id` do Cloudinary. */
export function imageUrl(publicId: string, variant: CloudinaryVariant): string {
  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${TRANSFORMATIONS[variant]}/${publicId}`;
}
