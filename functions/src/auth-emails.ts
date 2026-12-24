import { logger } from 'firebase-functions/v2';
import { type CallableRequest, HttpsError, onCall } from 'firebase-functions/v2/https';

import { authActionLink, RESEND_API_KEY } from './config';
import { auth } from './firebase';
import { type Lang, toLang } from './lang';
import { allow } from './limiter';
import { sendEmail } from './mail';
import { confirmNewEmail, passwordReset, verifyEmail } from './templates';

/**
 * Emails de conta. A app chama estas funções e, se falharem (exceto pelo limite
 * de pedidos), usa o envio do próprio Firebase (`src/features/auth/email-sender.ts`).
 */

/**
 * A app chama estas funções diretamente: o serviço no Cloud Run tem de aceitar
 * `allUsers` (quem exige sessão verifica `request.auth`). O deploy só dá essa
 * permissão ao criar a função; se faltar, tudo responde 403 e os emails saem
 * pelo Firebase. Para a repor (nome do serviço em minúsculas):
 *
 *   gcloud run services add-iam-policy-binding sendverificationemail \
 *     --region europe-west1 --project agyliza-app \
 *     --member=allUsers --role=roles/run.invoker
 */
const OPTIONS = { secrets: [RESEND_API_KEY], timeoutSeconds: 30 };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const errorCode = (error: unknown): string =>
  typeof error === 'object' && error && 'code' in error ? String(error.code) : '';

const tooMany = () => new HttpsError('resource-exhausted', 'too-many-requests');

const readEmail = (data: unknown): string => {
  const value = (data as { email?: unknown; newEmail?: unknown } | null) ?? {};
  const raw = typeof value.email === 'string' ? value.email : value.newEmail;
  const email = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw new HttpsError('invalid-argument', 'invalid-email');
  }
  return email;
};

/** A app envia a língua: quem ainda não tem perfil também recebe na sua. */
const readLang = (data: unknown): Lang => toLang((data as { lang?: unknown } | null)?.lang);

/**
 * Erros inesperados saem como `unavailable` (sem detalhes) para a app usar o
 * envio do Firebase; os `HttpsError` passam como estão.
 */
function handler<T>(name: string, run: (request: CallableRequest<unknown>) => Promise<T>) {
  return async (request: CallableRequest<unknown>): Promise<T> => {
    try {
      return await run(request);
    } catch (error) {
      if (error instanceof HttpsError) throw error;
      logger.error(name, error instanceof Error ? error.message : String(error));
      throw new HttpsError('unavailable', 'unavailable');
    }
  };
}

/** "Confirma o teu email", para quem tem a sessão iniciada. */
export const sendVerificationEmail = onCall(
  OPTIONS,
  handler('sendVerificationEmail', async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'unauthenticated');
    const user = await auth.getUser(request.auth.uid);
    if (!user.email) throw new HttpsError('failed-precondition', 'no-email');
    if (user.emailVerified) return { ok: true };
    if (!(await allow(`verify:${user.uid}`, 5))) throw tooMany();

    const lang = readLang(request.data);
    const link = authActionLink(await auth.generateEmailVerificationLink(user.email), lang);
    await sendEmail(user.email, verifyEmail(user.email, link, lang), { tag: 'verify-email' });
    return { ok: true };
  }),
);

/** "Redefinir palavra-passe". Pública: quem a pede não tem sessão. */
export const sendPasswordResetEmail = onCall(
  OPTIONS,
  handler('sendPasswordResetEmail', async (request) => {
    const email = readEmail(request.data);
    if (!(await allow(`reset-ip:${request.rawRequest.ip ?? ''}`, 20))) throw tooMany();
    if (!(await allow(`reset:${email}`, 5))) throw tooMany();

    const lang = readLang(request.data);
    let link: string;
    try {
      link = authActionLink(await auth.generatePasswordResetLink(email), lang);
    } catch (error) {
      // Responde igual para não revelar que emails têm conta.
      if (
        errorCode(error).endsWith('email-not-found') ||
        errorCode(error).endsWith('user-not-found')
      ) {
        return { ok: true };
      }
      throw error;
    }
    await sendEmail(email, passwordReset(email, link, lang), { tag: 'password-reset' });
    return { ok: true };
  }),
);

const RECENT_LOGIN_SECONDS = 5 * 60;

/**
 * Mudar de email: envia ao email novo o link de confirmação. Quando o link é
 * aplicado, o próprio Firebase avisa o email antigo (com o link para repor).
 * Exige sessão iniciada há menos de 5 minutos, como o Firebase no cliente.
 */
export const requestEmailChange = onCall(
  OPTIONS,
  handler('requestEmailChange', async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'unauthenticated');
    const newEmail = readEmail(request.data);
    const authTime = request.auth.token.auth_time;
    if (Date.now() / 1000 - authTime > RECENT_LOGIN_SECONDS) {
      throw new HttpsError('failed-precondition', 'requires-recent-login');
    }

    const user = await auth.getUser(request.auth.uid);
    if (!user.email) throw new HttpsError('failed-precondition', 'no-email');
    if (user.email.toLowerCase() === newEmail) {
      throw new HttpsError('invalid-argument', 'same-email');
    }
    if (!(await allow(`change-email:${user.uid}`, 5))) throw tooMany();

    const lang = readLang(request.data);
    let link: string;
    try {
      link = authActionLink(
        await auth.generateVerifyAndChangeEmailLink(user.email, newEmail),
        lang,
      );
    } catch (error) {
      if (errorCode(error).endsWith('email-already-exists')) {
        throw new HttpsError('already-exists', 'email-already-in-use');
      }
      throw error;
    }
    await sendEmail(newEmail, confirmNewEmail(newEmail, link, lang), { tag: 'change-email' });
    return { ok: true };
  }),
);
