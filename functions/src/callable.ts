import { type CallableRequest, HttpsError } from 'firebase-functions/v2/https';

import { allow } from './limiter';

/**
 * Peças comuns às funções chamadas pela app. As mensagens em português são
 * mostradas ao utilizador (a app traduz-as: `src/lib/callable.ts`).
 */

const ID = /^[A-Za-z0-9_-]{1,128}$/;

export const fail = (
  code: 'failed-precondition' | 'permission-denied' | 'not-found',
  message: string,
) => new HttpsError(code, message);

export function readId(data: unknown, key: string, pattern = ID): string {
  const value = (data as Record<string, unknown> | null)?.[key];
  if (typeof value !== 'string' || !pattern.test(value)) {
    throw new HttpsError('invalid-argument', 'Pedido inválido.');
  }
  return value;
}

/** Sessão iniciada e email confirmado (como `hasVerifiedEmail` nas regras). */
export function requireUser(request: CallableRequest<unknown>): string {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Inicie sessão para continuar.');
  const { token, uid } = request.auth;
  if (!token.email_verified && token.firebase?.sign_in_provider === 'password') {
    throw fail('permission-denied', 'Confirme primeiro o seu email.');
  }
  return uid;
}

export async function limit(key: string, max: number) {
  if (!(await allow(key, max))) {
    throw new HttpsError('resource-exhausted', 'Demasiados pedidos. Tente de novo mais tarde.');
  }
}
