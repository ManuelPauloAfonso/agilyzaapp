import { getStorage } from 'firebase-admin/storage';
import { logger } from 'firebase-functions/v2';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';

import { storagePathFromUrl } from './storage-paths';

/**
 * Apaga do Storage as imagens que deixaram de ser usadas: fotos que saíram de
 * um quarto (ou do quarto apagado) e a foto de perfil antiga. Fotos do
 * Cloudinary e do seed são ignoradas (não são do Storage).
 */

type Photo = { url?: unknown; thumbUrl?: unknown } | string;

/** Caminhos no Storage das fotos (versão grande e miniatura). */
export function photoPaths(photos: unknown): Set<string> {
  const paths = new Set<string>();
  if (!Array.isArray(photos)) return paths;
  for (const photo of photos as Photo[]) {
    const urls = typeof photo === 'string' ? [photo] : [photo?.url, photo?.thumbUrl];
    for (const url of urls) {
      const path = typeof url === 'string' ? storagePathFromUrl(url) : null;
      if (path) paths.add(path);
    }
  }
  return paths;
}

/** Caminhos em `before` que já não estão em `after`. */
export const removedPaths = (before: Set<string>, after: Set<string>): string[] =>
  [...before].filter((path) => !after.has(path));

async function deletePaths(paths: string[], context: string): Promise<void> {
  if (paths.length === 0) return;
  const bucket = getStorage().bucket();
  await Promise.all(
    paths.map((path) =>
      bucket
        .file(path)
        .delete({ ignoreNotFound: true })
        .catch((error: unknown) =>
          logger.error(context, path, error instanceof Error ? error.message : error),
        ),
    ),
  );
}

export const onRoomPhotosChanged = onDocumentWritten('rooms/{roomId}', async (event) => {
  const before = photoPaths(event.data?.before.get('photos'));
  const after = photoPaths(event.data?.after.exists ? event.data.after.get('photos') : []);
  await deletePaths(removedPaths(before, after), 'onRoomPhotosChanged');
});

export const onAvatarChanged = onDocumentWritten('users/{uid}', async (event) => {
  const avatar = (data: FirebaseFirestore.DocumentData | undefined) => {
    const url = (data?.photo as { url?: unknown } | undefined)?.url;
    const path = typeof url === 'string' ? storagePathFromUrl(url) : null;
    return new Set(path ? [path] : []);
  };
  const before = avatar(event.data?.before.data());
  const after = avatar(event.data?.after.data());
  await deletePaths(removedPaths(before, after), 'onAvatarChanged');
});
