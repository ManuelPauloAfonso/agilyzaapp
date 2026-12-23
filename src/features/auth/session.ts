import { onIdTokenChanged, type User } from 'firebase/auth';
import { useSyncExternalStore } from 'react';

import { auth } from '@/lib/firebase';

import { needsEmailConfirmation } from './email-confirmation';

/**
 * Sessão real via useSyncExternalStore. `onIdTokenChanged` (e não
 * `onAuthStateChanged`) porque também avisa quando a mesma conta é relida: é
 * assim que o bloqueio "Confirme o seu email" sai sozinho.
 */
type AuthSnapshot = {
  user: User | null;
  loading: boolean;
  /** Entrou com palavra-passe e ainda não confirmou o email: não usa a app. */
  emailPending: boolean;
};

// Snapshot de servidor estável (SSR): o `useSyncExternalStore` exige que o
// `getServerSnapshot` devolva sempre a mesma referência (senão entra em loop).
const SERVER_SNAPSHOT: AuthSnapshot = { user: null, loading: true, emailPending: false };

let snapshot: AuthSnapshot = {
  user: auth.currentUser,
  loading: true,
  emailPending: needsEmailConfirmation(auth.currentUser),
};
const listeners = new Set<() => void>();

onIdTokenChanged(auth, (user) => {
  snapshot = { user, loading: false, emailPending: needsEmailConfirmation(user) };
  listeners.forEach((listener) => {
    listener();
  });
  if (user) void renewStaleToken(user);
});

/** Contas cujo token já foi renovado nesta sessão (nunca repete em ciclo). */
const renewed = new Set<string>();

/**
 * As regras do Firestore leem o token, que dura 1 hora e pode ser de antes da
 * confirmação (ex.: abriu o link no computador): sem o renovar, publicar,
 * reservar ou enviar mensagens era recusado.
 */
async function renewStaleToken(user: User): Promise<void> {
  if (!user.emailVerified || renewed.has(user.uid)) return;
  try {
    const { claims } = await user.getIdTokenResult();
    if (claims.email_verified === true || renewed.has(user.uid)) return;
    renewed.add(user.uid);
    await user.getIdToken(true);
  } catch {
    // Sem rede: tenta outra vez na próxima atualização da sessão.
    renewed.delete(user.uid);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAuthUser() {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => SERVER_SNAPSHOT,
  );
}
