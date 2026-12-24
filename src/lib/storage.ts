import * as Crypto from 'expo-crypto';
import {
  getDownloadURL,
  ref,
  type StorageError,
  type UploadTask,
  uploadBytesResumable,
} from 'firebase/storage';
import { t } from '@/i18n';

import { CancelledError, OfflineError } from './errors';
import { storage } from './firebase';
import { storagePaths } from './storage-paths';

/**
 * Envio de imagens para o Firebase Storage (regras em `storage.rules`). As
 * imagens já vão redimensionadas do telemóvel (`features/rooms/publish/upload.ts`
 * e `features/users/avatar.ts`), porque o Storage não as transforma na entrega.
 */

/** Tempo máximo de um envio (sem progresso) antes de desistir. */
const UPLOAD_TIMEOUT_MS = 60_000;

export { storagePaths };

/** Id aleatório para o nome de um ficheiro novo (nunca reaproveita nomes). */
export const newFileId = (): string => Crypto.randomUUID().replaceAll('-', '');

const OFFLINE_CODES = new Set(['storage/retry-limit-exceeded', 'storage/unknown']);

function uploadError(error: StorageError): Error {
  if (error.code === 'storage/canceled') return new CancelledError();
  if (OFFLINE_CODES.has(error.code)) return new OfflineError();
  if (error.code === 'storage/unauthorized') {
    return new Error(t('Não tem permissão para enviar esta imagem (máx. 5 MB, só fotos).'));
  }
  return error;
}

/**
 * Envia um ficheiro local (`file://…` ou `blob:` na web) para `path` e devolve
 * o URL público de download. Progresso de 0 a 1; `signal` cancela
 * (`CancelledError`); sem rede rejeita com `OfflineError`; 60 s sem progresso
 * rejeita com erro de tempo.
 */
export async function uploadFile(
  uri: string,
  path: string,
  options: { onProgress?: (fraction: number) => void; signal?: AbortSignal } = {},
): Promise<string> {
  const { onProgress, signal } = options;
  if (signal?.aborted) throw new CancelledError();

  let blob: Blob;
  try {
    blob = await (await fetch(uri)).blob();
  } catch {
    throw new Error(t('Não foi possível ler a imagem escolhida.'));
  }

  const objectRef = ref(storage, path);
  const task: UploadTask = uploadBytesResumable(objectRef, blob, {
    contentType: 'image/jpeg',
    cacheControl: 'public, max-age=31536000, immutable',
  });

  await new Promise<void>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let timedOut = false;
    const restartTimer = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timedOut = true;
        task.cancel();
      }, UPLOAD_TIMEOUT_MS);
    };
    const onAbort = () => task.cancel();
    const cleanup = () => {
      if (timer) clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    };

    signal?.addEventListener('abort', onAbort);
    restartTimer();

    task.on(
      'state_changed',
      (snapshot) => {
        restartTimer();
        if (snapshot.totalBytes > 0) onProgress?.(snapshot.bytesTransferred / snapshot.totalBytes);
      },
      (error) => {
        cleanup();
        if (timedOut) {
          reject(
            new Error(
              t('O envio da imagem demorou demasiado tempo. Verifique a ligação e tente de novo.'),
            ),
          );
          return;
        }
        reject(uploadError(error));
      },
      () => {
        cleanup();
        resolve();
      },
    );
  });

  return getDownloadURL(objectRef);
}
