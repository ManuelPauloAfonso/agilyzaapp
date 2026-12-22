import type { Env } from './index';

type ServiceAccount = {
  project_id: string;
  client_email: string;
  private_key: string;
  token_uri: string;
};

export type LinkType = 'VERIFY_EMAIL' | 'PASSWORD_RESET';

/** Erro devolvido pela Google (ex.: `EMAIL_NOT_FOUND`). */
export class GoogleError extends Error {}

const encode = (data: string | ArrayBuffer): string => {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
};

async function post<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    method: 'POST',
    signal: AbortSignal.timeout(8_000),
  });
  const body = (await response.json().catch(() => null)) as
    | (T & { error?: { message?: string } | string })
    | null;
  if (!response.ok || !body) {
    const error = body?.error;
    const reason = typeof error === 'string' ? error : error?.message;
    throw new GoogleError(reason ?? `HTTP ${response.status}`);
  }
  return body;
}

// Reaproveitado entre pedidos enquanto o Worker estiver vivo.
let cachedToken: { value: string; expiresAt: number } | null = null;

async function accessToken(account: ServiceAccount): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.value;

  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${encode(
    JSON.stringify({
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/cloud-platform',
      aud: account.token_uri,
      iat: now,
      exp: now + 3600,
    }),
  )}`;
  const der = atob(account.private_key.replace(/-----[^-]+-----|\s/g, ''));
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey(
    'pkcs8',
    Uint8Array.from(der, (c) => c.charCodeAt(0)),
    algorithm,
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    algorithm.name,
    key,
    new TextEncoder().encode(unsigned),
  );

  const token = await post<{ access_token: string; expires_in: number }>(account.token_uri, {
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${encode(signature)}`,
    }),
  });
  cachedToken = {
    value: token.access_token,
    expiresAt: Date.now() + (token.expires_in - 300) * 1000,
  };
  return cachedToken.value;
}

async function callAuth<T>(env: Env, method: string, data: object): Promise<T> {
  const account = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT) as ServiceAccount;
  return post<T>(`${env.IDENTITY_URL}/v1/projects/${account.project_id}/accounts:${method}`, {
    headers: {
      Authorization: `Bearer ${await accessToken(account)}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
}

export type AuthUser = { localId: string; email?: string; emailVerified?: boolean };

/** Dono do token da sessão. A Google valida a assinatura e a validade. */
export async function userFromIdToken(env: Env, idToken: string): Promise<AuthUser | null> {
  const { users } = await post<{ users?: AuthUser[] }>(
    `${env.IDENTITY_URL}/v1/accounts:lookup?key=${env.FIREBASE_API_KEY}`,
    { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) },
  );
  return users?.[0] ?? null;
}

/** Cria o link do Firebase sem enviar o email dele. */
export async function createLink(env: Env, type: LinkType, email: string): Promise<string> {
  const { oobLink } = await callAuth<{ oobLink: string }>(env, 'sendOobCode', {
    requestType: type,
    email,
    returnOobLink: true,
  });
  // A página do Firebase onde o link abre, em português.
  const url = new URL(oobLink);
  url.searchParams.set('lang', 'pt-PT');
  return url.toString();
}
