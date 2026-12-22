import { sendEmail } from './email';
import { createLink, GoogleError, userFromIdToken } from './google';
import type { Limiter } from './limiter';

export { Limiter } from './limiter';

export interface Env {
  LIMITER: DurableObjectNamespace<Limiter>;
  EMAIL_FROM: string;
  FIREBASE_API_KEY: string;
  IDENTITY_URL: string;
  RESEND_URL: string;
  RESEND_API_KEY: string;
  FIREBASE_SERVICE_ACCOUNT: string;
}

const reply = (status: number, error?: string) =>
  Response.json(error ? { error } : { ok: true }, { status });

const tooMany = () => reply(429, 'too-many-requests');

const allow = (env: Env, key: string, max: number): Promise<boolean> =>
  env.LIMITER.get(env.LIMITER.idFromName(key)).allow(max);

/** "Confirma o teu email", para quem tem a sessão iniciada. */
async function verify(request: Request, env: Env): Promise<Response> {
  const idToken = request.headers.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!idToken) return reply(401, 'unauthenticated');

  let user: Awaited<ReturnType<typeof userFromIdToken>>;
  try {
    user = await userFromIdToken(env, idToken);
  } catch (error) {
    if (error instanceof GoogleError && /ID_TOKEN|USER_/.test(error.message)) {
      return reply(401, 'unauthenticated');
    }
    throw error;
  }
  if (!user?.email) return reply(401, 'unauthenticated');
  if (user.emailVerified) return reply(200);
  if (!(await allow(env, `verify:${user.localId}`, 5))) return tooMany();

  await sendEmail(
    env,
    'VERIFY_EMAIL',
    user.email,
    await createLink(env, 'VERIFY_EMAIL', user.email),
  );
  return reply(200);
}

/** "Redefinir palavra-passe". Pública: quem a pede não tem sessão. */
async function reset(request: Request, env: Env): Promise<Response> {
  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return reply(400, 'invalid-email');
  }

  // Remetente de teste: responde igual para todos, antes de procurar a conta
  // (senão o erro revelava que emails têm conta).
  if (env.EMAIL_FROM.includes('@resend.dev')) return reply(503, 'test-sender');

  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  if (!(await allow(env, `reset-ip:${ip}`, 20))) return tooMany();
  if (!(await allow(env, `reset:${email}`, 5))) return tooMany();

  let link: string;
  try {
    link = await createLink(env, 'PASSWORD_RESET', email);
  } catch (error) {
    // Não diz se a conta existe.
    if (error instanceof GoogleError && error.message.startsWith('EMAIL_NOT_FOUND')) {
      return reply(200);
    }
    throw error;
  }
  await sendEmail(env, 'PASSWORD_RESET', email, link);
  return reply(200);
}

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (request.method !== 'POST') return reply(404, 'not-found');
    try {
      if (pathname === '/verify') return await verify(request, env);
      if (pathname === '/reset') return await reset(request, env);
      return reply(404, 'not-found');
    } catch (error) {
      // A app recebe isto e usa o envio do próprio Firebase.
      console.error(pathname, error instanceof Error ? error.message : String(error));
      return reply(503, 'unavailable');
    }
  },
} satisfies ExportedHandler<Env>;
