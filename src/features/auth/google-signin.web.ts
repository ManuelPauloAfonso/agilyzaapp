import {
  GoogleAuthProvider,
  reauthenticateWithCredential,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import { t } from '@/i18n';
import { auth } from '@/lib/firebase';

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutFromGoogle() {
  // Na web, o popup não mantém uma sessão Google separada — nada a fazer.
}

/** Só no telemóvel (ver `google-signin.ts`). */
export async function confirmEmailWithGoogle(_user: User): Promise<boolean> {
  throw new Error(t('Confirme com a Google na app do telemóvel'));
}

/** Reautentica o utilizador atual com a conta Google (para apagar a conta). */
export async function reauthenticateWithGoogle() {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const user = auth.currentUser;
  if (!user || !credential) throw new Error(t('Não foi possível confirmar a conta Google'));
  await reauthenticateWithCredential(user, credential);
}
