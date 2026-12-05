import { Platform } from 'react-native';

import { CancelledError, OfflineError } from './errors';

/** Tempo máximo de um envio (sem resposta) antes de desistir. */
const UPLOAD_TIMEOUT_MS = 60_000;

/**
 * Upload "unsigned" de imagens para o Cloudinary.
 *
 * A app nunca usa API key/secret: só o cloud name e o upload preset, que são
 * públicos por natureza. O preset deve estar configurado no Cloudinary para
 * aceitar uploads unsigned e NÃO deve permitir `public_id`/`overwrite`.
 */

const CLOUD_NAME = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

export type CloudinaryVariant = 'thumb' | 'full' | 'avatar';

const TRANSFORMATIONS: Record<CloudinaryVariant, string> = {
  // Cartões (Home, Guardados, Os meus quartos).
  thumb: 'w_400,h_300,c_fill,f_auto,q_auto',
  // Detalhe do quarto.
  full: 'w_1200,c_limit,f_auto,q_auto',
  // Foto de perfil (corte quadrado centrado no rosto).
  avatar: 'w_200,h_200,c_fill,g_face,f_auto,q_auto',
};

export type UploadedImage = {
  publicId: string;
  url: string;
};

function assertConfigured(preset?: string) {
  if (!CLOUD_NAME || !preset) {
    throw new Error(
      'Cloudinary não está configurado. Defina EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME e o upload preset no .env.',
    );
  }
}

/** URL de entrega otimizada para um `public_id` do Cloudinary. */
export function imageUrl(publicId: string, variant: CloudinaryVariant): string {
  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${TRANSFORMATIONS[variant]}/${publicId}`;
}

/** Mensagem de erro devolvida pelo Cloudinary, quando existe. */
function cloudinaryError(status: number, body: string): string {
  try {
    const data = JSON.parse(body) as { error?: { message?: string } };
    if (data.error?.message) return data.error.message;
  } catch {
    // resposta não-JSON: usa o texto simples abaixo
  }
  return `O envio da imagem falhou (${status}).`;
}

/**
 * Envia uma imagem local para o Cloudinary com progresso (0–1).
 *
 * Funciona no nativo (multipart com `{ uri, name, type }`) e na web
 * (multipart com o Blob obtido a partir do URI local).
 *
 * O `preset` é opcional: por defeito usa o preset das fotos dos quartos
 * (`EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET`). Para avatares passa-se
 * `EXPO_PUBLIC_CLOUDINARY_AVATAR_PRESET`.
 *
 * `signal` cancela o envio (rejeita com `CancelledError`). Sem rede rejeita com
 * `OfflineError`; ao fim de 60 s sem resposta rejeita com erro de tempo.
 */
export async function uploadImage(
  uri: string,
  onProgress?: (fraction: number) => void,
  preset?: string,
  signal?: AbortSignal,
): Promise<UploadedImage> {
  const uploadPreset = preset ?? UPLOAD_PRESET;
  assertConfigured(uploadPreset);
  if (signal?.aborted) throw new CancelledError();

  const form = new FormData();
  form.append('upload_preset', uploadPreset as string);

  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    form.append('file', blob, 'photo.jpg');
  } else {
    form.append('file', {
      uri,
      name: 'photo.jpg',
      type: 'image/jpeg',
    } as unknown as Blob);
  }

  return new Promise<UploadedImage>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`);
    xhr.timeout = UPLOAD_TIMEOUT_MS;

    const onAbort = () => xhr.abort();
    signal?.addEventListener('abort', onAbort);
    const cleanup = () => signal?.removeEventListener('abort', onAbort);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(event.loaded / event.total);
      }
    };

    xhr.onload = () => {
      cleanup();
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as {
            public_id?: string;
            secure_url?: string;
          };
          if (!data.public_id || !data.secure_url) {
            reject(new Error('Resposta inválida do Cloudinary.'));
            return;
          }
          resolve({ publicId: data.public_id, url: data.secure_url });
        } catch {
          reject(new Error('Resposta inválida do Cloudinary.'));
        }
        return;
      }
      reject(new Error(cloudinaryError(xhr.status, xhr.responseText)));
    };

    xhr.onerror = () => {
      cleanup();
      reject(new OfflineError());
    };
    xhr.ontimeout = () => {
      cleanup();
      reject(
        new Error(
          'O envio da imagem demorou demasiado tempo. Verifique a ligação e tente de novo.',
        ),
      );
    };
    xhr.onabort = () => {
      cleanup();
      reject(new CancelledError());
    };

    xhr.send(form);
  });
}
