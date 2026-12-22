import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  type User,
  updateProfile,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useSyncExternalStore } from 'react';
import { unregisterPushToken } from '@/features/notifications/api';
import { getCurrentPushToken } from '@/features/notifications/token';
import { withoutUndefined } from '@/features/users/api';
import { userKeys } from '@/features/users/queries';
import type { UserProfileInput } from '@/features/users/schemas';
import { auth, db } from '@/lib/firebase';
import { sendPasswordResetLink } from './email-sender';
import { promptEmailVerification, sendFirstVerificationEmail } from './email-verification';
import { signInWithGoogle, signOutFromGoogle } from './google-signin';
import type { LoginInput, RegisterInput } from './schemas';
import { useAuthStore } from './store';

// ---------------------------------------------------------------------------
// Sessão real (onAuthStateChanged) via useSyncExternalStore.
// ---------------------------------------------------------------------------

type AuthSnapshot = { user: User | null; loading: boolean };

// Snapshot de servidor estável (SSR): o `useSyncExternalStore` exige que o
// `getServerSnapshot` devolva sempre a mesma referência (senão entra em loop).
const SERVER_SNAPSHOT: AuthSnapshot = { user: null, loading: true };

let snapshot: AuthSnapshot = { user: auth.currentUser, loading: true };
const listeners = new Set<() => void>();

onAuthStateChanged(auth, (user) => {
  snapshot = { user, loading: false };
  listeners.forEach((listener) => {
    listener();
  });
});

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

// ---------------------------------------------------------------------------
// Login / registo / recuperação de palavra-passe.
// ---------------------------------------------------------------------------

export function useLogin() {
  return useMutation({
    mutationFn: async (input: LoginInput) => {
      const cred = await signInWithEmailAndPassword(auth, input.email, input.password);
      return cred.user;
    },
    // No hook (não no ecrã): o modal de login fecha logo a seguir.
    onSuccess: (user) => void promptEmailVerification(user),
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: RegisterInput) => {
      // A sessão começa logo no createUser, antes de o perfil existir. Enquanto
      // isto decorre, o layout não pode mandar o utilizador para o account-type.
      const { setRegistering } = useAuthStore.getState();
      setRegistering(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, input.email, input.password);
        try {
          await createProfile(cred.user, input);
        } catch {
          // A conta já existe: o account-type pede os dados e grava o perfil.
          throw new Error(
            'A sua conta foi criada, mas não foi possível guardar o perfil. Escolha o tipo de conta para concluir.',
          );
        } finally {
          // O `useMyProfile` pode ter lido `null` antes do setDoc: relê antes de
          // terminar, para seguir direto para a app.
          await queryClient.invalidateQueries({ queryKey: userKeys.all });
          // Também quando o perfil falha: a conta existe e precisa do link.
          void sendFirstVerificationEmail(cred.user);
        }
        return cred.user;
      } finally {
        setRegistering(false);
      }
    },
  });
}

async function createProfile(user: User, input: RegisterInput) {
  await updateProfile(user, { displayName: input.name });

  const base = { name: input.name, email: input.email, onboardingCompleted: true };
  const profile: UserProfileInput =
    input.accountType === 'student'
      ? {
          ...base,
          accountType: 'student',
          studentType: input.studentType,
          ...(input.studentType === 'international' ? { country: input.country } : {}),
        }
      : {
          ...base,
          accountType: 'landlord',
          landlordType: input.landlordType,
          ...(input.landlordType === 'property_manager'
            ? { companyName: input.companyName, nif: input.nif }
            : {}),
        };

  await setDoc(doc(db, 'users', user.uid), {
    ...withoutUndefined(profile),
    acceptedTermsAt: serverTimestamp(),
    createdAt: serverTimestamp(),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async (email: string) => {
      await sendPasswordResetLink(email);
    },
  });
}

// ---------------------------------------------------------------------------
// Google (plataforma resolvida em google-signin.ts / google-signin.web.ts).
// ---------------------------------------------------------------------------

export function useGoogleSignIn() {
  return useMutation({
    mutationFn: signInWithGoogle,
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { offlineOk: true },
    mutationFn: async () => {
      // Remove o token de push deste dispositivo antes de terminar sessão.
      const uid = auth.currentUser?.uid;
      const token = getCurrentPushToken();
      if (uid && token) {
        // Offline a escrita ficaria em fila para sempre: no máximo 3 s.
        await Promise.race([
          unregisterPushToken(uid, token).catch(() => {}),
          new Promise((resolve) => setTimeout(resolve, 3000)),
        ]);
      }
      await signOutFromGoogle();
      await auth.signOut();
    },
    onSuccess: () => {
      // Limpa a cache (perfil, favoritos, etc.) para não vazar entre utilizadores.
      queryClient.clear();
    },
  });
}
