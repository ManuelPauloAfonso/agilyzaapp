import { sendEmailVerification, sendPasswordResetEmail, type User } from 'firebase/auth';

import { auth } from '@/lib/firebase';

/** Cloudflare Worker que envia os nossos modelos pelo Resend (pasta `worker/`). */
const EMAIL_API_URL = process.env.EXPO_PUBLIC_EMAIL_API_URL;

const TIMEOUT_MS = 20_000;

/** `true` se o Worker enviou; `false` se é preciso usar o envio do Firebase. */
async function sendWithWorker(path: string, init: RequestInit): Promise<boolean> {
  if (!EMAIL_API_URL) return false;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let status: number;
  try {
    const response = await fetch(`${EMAIL_API_URL}${path}`, {
      ...init,
      method: 'POST',
      signal: controller.signal,
    });
    status = response.status;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
  // O limite de pedidos não tem alternativa: é mesmo para parar.
  if (status === 429) {
    throw Object.assign(new Error('Demasiados pedidos'), { code: 'auth/too-many-requests' });
  }
  return status === 200;
}

/** Email com o link para confirmar a conta. */
export async function sendVerificationLink(user: User): Promise<void> {
  const headers = { Authorization: `Bearer ${await user.getIdToken()}` };
  if (await sendWithWorker('/verify', { headers })) return;
  await sendEmailVerification(user);
}

/** Email com o link para escolher uma palavra-passe nova. */
export async function sendPasswordResetLink(email: string): Promise<void> {
  const init = {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  };
  if (await sendWithWorker('/reset', init)) return;
  await sendPasswordResetEmail(auth, email);
}
