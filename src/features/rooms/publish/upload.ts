import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { CancelledError } from '@/lib/errors';
import { newFileId, storagePaths, uploadFile } from '@/lib/storage';
import type { RoomPhoto } from '../schemas';
import type { PublishPhoto } from './schemas';

/** Versão grande (detalhe do quarto): lado maior até 1600 px. */
const FULL_MAX_EDGE = 1600;
/** Miniatura (cartões): 600×450 (4:3), cortada ao centro. */
const THUMB_WIDTH = 600;
const THUMB_HEIGHT = 450;
const QUALITY = 0.7;

/**
 * Prepara as duas versões de uma foto, em JPEG. O Firebase Storage não
 * redimensiona na entrega (o Cloudinary fazia-o), por isso é feito aqui.
 */
export async function preparePhoto(uri: string): Promise<{ full: string; thumb: string }> {
  const fullImage = await ImageManipulator.manipulate(uri, {
    maxWidth: FULL_MAX_EDGE,
    maxHeight: FULL_MAX_EDGE,
  }).renderAsync();
  const full = await fullImage.saveAsync({ compress: QUALITY, format: SaveFormat.JPEG });

  // Escala para cobrir 600×450 e corta o centro.
  const scale = Math.max(THUMB_WIDTH / full.width, THUMB_HEIGHT / full.height);
  const width = Math.round(full.width * scale);
  const height = Math.round(full.height * scale);
  const thumbImage = await ImageManipulator.manipulate(full.uri)
    .resize({ width, height })
    .crop({
      originX: Math.max(0, Math.floor((width - THUMB_WIDTH) / 2)),
      originY: Math.max(0, Math.floor((height - THUMB_HEIGHT) / 2)),
      width: Math.min(THUMB_WIDTH, width),
      height: Math.min(THUMB_HEIGHT, height),
    })
    .renderAsync();
  const thumb = await thumbImage.saveAsync({ compress: QUALITY, format: SaveFormat.JPEG });

  return { full: full.uri, thumb: thumb.uri };
}

export type UploadedPhoto = RoomPhoto;

/**
 * Prepara e envia as fotos em sequência para `rooms/{ownerId}/…` no Storage.
 *
 * Fotos que já têm `url` (envios anteriores, fotos antigas do Cloudinary ou do
 * seed) são reaproveitadas, o que permite "Tentar de novo" sem voltar a enviar
 * o que já subiu.
 */
export async function uploadRoomPhotos(
  ownerId: string,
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
      results.push({ publicId: photo.publicId, url: photo.url, thumbUrl: photo.thumbUrl ?? null });
      onProgress?.((index + 1) / total);
      continue;
    }

    if (signal?.aborted) throw new CancelledError();
    const prepared = await preparePhoto(photo.uri);
    const paths = storagePaths.roomPhoto(ownerId, newFileId());

    // A miniatura é pequena: conta 10% do progresso desta foto.
    const thumbUrl = await uploadFile(prepared.thumb, paths.thumb, {
      signal,
      onProgress: (fraction) => onProgress?.((index + fraction * 0.1) / total),
    });
    const url = await uploadFile(prepared.full, paths.full, {
      signal,
      onProgress: (fraction) => onProgress?.((index + 0.1 + fraction * 0.9) / total),
    });

    const uploaded: UploadedPhoto = { publicId: null, url, thumbUrl };
    results.push(uploaded);
    onUploaded?.(photo.id, uploaded);
    onProgress?.((index + 1) / total);
  }

  return results;
}
