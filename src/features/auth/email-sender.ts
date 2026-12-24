import { sendEmailVerification, sendPasswordResetEmail, type User } from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import { getLanguage, t } from '@/i18n';

import { auth, functions } from '@/lib/firebase';

/**
 * Os emails de conta saem pelas Cloud Functions (pasta `functions/`), com os
 * nossos modelos e pela Resend. Se a função falhar ou ainda não estiver
 * publicada, usa o envio do próprio Firebase.
 */

const TIMEOUT_MS = 20_000;

/** `true` se a função enviou; `false` se é preciso usar o envio do Firebase. */
async function sendWithFunction(name: string, data: object = {}): Promise<boolean> {
  try {
    await httpsCallable(functions, name, { timeout: TIMEOUT_MS })({
      ...data,
      lang: getLanguage(),
    });
    return true;
  } catch (error) {
    // O limite de pedidos não tem alternativa: é mesmo para parar.
    if ((error as { code?: string }).code === 'functions/resource-exhausted') {
      throw Object.assign(new Error(t('Demasiados pedidos')), { code: 'auth/too-many-requests' });
    }
    // Sem isto a falha passa despercebida: o envio do Firebase cai muito no spam.
    console.warn(`[email] ${name} falhou, a usar o envio do Firebase`, error);
    return false;
  }
}

/** Email com o link para confirmar a conta. */
export async function sendVerificationLink(user: User): Promise<void> {
  if (await sendWithFunction('sendVerificationEmail')) return;
  await sendEmailVerification(user);
}

/** Email com o link para escolher uma palavra-passe nova. */
export async function sendPasswordResetLink(email: string): Promise<void> {
  if (await sendWithFunction('sendPasswordResetEmail', { email })) return;
  await sendPasswordResetEmail(auth, email);
}
