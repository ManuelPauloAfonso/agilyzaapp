import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { uploadImage } from '@/lib/cloudinary';
import { CancelledError } from '@/lib/errors';
import type { PublishPhoto } from './schemas';

const MAX_EDGE = 1600;
const QUALITY = 0.7;

/** Reduz a imagem para 1600 px no lado maior e guarda em JPEG (qualidade 0.7). */
export async function compressPhoto(uri: string): Promise<string> {
  const context = ImageManipulator.manipulate(uri, {
    maxWidth: MAX_EDGE,
    maxHeight: MAX_EDGE,
  });
  const image = await context.renderAsync();
  const result = await image.saveAsync({ compress: QUALITY, format: SaveFormat.JPEG });
  return result.uri;
}

export type UploadedPhoto = { publicId: string | null; url: string };

/**
 * Comprime e envia as fotos em sequência.
 *
 * Fotos que já têm `url` (envios anteriores ou fotos antigas do seed) são
 * reaproveitadas, o que permite "Tentar de novo" sem voltar a enviar o que já
 * subiu.
 */
export async function uploadRoomPhotos(
  photos: PublishPhoto[],
  options: {
    onProgress?: (fraction: number) => void;
    onUploaded?: (photoId: string, uploaded: UploadedPhoto) => void;
    /** Cancela o envio (as fotos já enviadas ficam guardadas para retomar). */
    signal?: AbortSignal;
  } = {},
): Promise<UploadedPhoto[]> {
  const { onProgress, onUploaded, signal } = options;
  const total = photos.length;
  const results: UploadedPhoto[] = [];

  for (let index = 0; index < photos.length; index += 1) {
    const photo = photos[index];

    if (photo.url) {
      results.push({ publicId: photo.publicId, url: photo.url });
      onProgress?.((index + 1) / total);
      continue;
    }

    if (signal?.aborted) throw new CancelledError();
    const compressedUri = await compressPhoto(photo.uri);
    const uploaded = await uploadImage(
      compressedUri,
      (fraction) => {
        onProgress?.((index + fraction) / total);
      },
      undefined,
      signal,
    );

    results.push(uploaded);
    onUploaded?.(photo.id, uploaded);
    onProgress?.((index + 1) / total);
  }

  return results;
}
