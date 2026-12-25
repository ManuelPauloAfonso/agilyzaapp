import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  type User,
  updateProfile,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { tracked } from '@/features/analytics/track';
import { studentTypeFor } from '@/features/location/country';
import { unregisterPushToken } from '@/features/notifications/api';
import { getCurrentPushToken } from '@/features/notifications/token';
import { withoutUndefined } from '@/features/users/api';
import { userKeys } from '@/features/users/queries';
import type { UserProfileInput } from '@/features/users/schemas';
import { t } from '@/i18n';
import { auth, db } from '@/lib/firebase';
import { sendPasswordResetLink } from './email-sender';
import { sendConfirmationEmail } from './email-verification';
import { signInWithGoogle, signOutFromGoogle } from './google-signin';
import type { LoginInput, RegisterInput } from './schemas';
import { useAuthStore } from './store';

export { useAuthUser } from './session';

// ---------------------------------------------------------------------------
// Login / registo / recuperação de palavra-passe.
// ---------------------------------------------------------------------------

export function useLogin() {
  return useMutation({
    meta: tracked('login', () => ({ method: 'password' })),
    mutationFn: async (input: LoginInput) => {
      const cred = await signInWithEmailAndPassword(auth, input.email, input.password);
      return cred.user;
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: tracked<RegisterInput>('sign_up', (v) => ({
      method: 'password',
      account_type: v.accountType,
    })),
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
            t(
              'A sua conta foi criada, mas não foi possível guardar o perfil. Escolha o tipo de conta para concluir.',
            ),
          );
        } finally {
          // O `useMyProfile` pode ter lido `null` antes do setDoc: relê antes de
          // terminar, para seguir direto para a app.
          await queryClient.invalidateQueries({ queryKey: userKeys.all });
          // Também quando o perfil falha: a conta existe e precisa do link.
          void sendConfirmationEmail(cred.user);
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
          studentType: studentTypeFor(input.country),
          country: input.country,
          city: input.city,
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
    meta: tracked('login', () => ({ method: 'google' })),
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
