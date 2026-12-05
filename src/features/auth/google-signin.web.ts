import { GoogleAuthProvider, reauthenticateWithCredential, signInWithPopup } from 'firebase/auth';
import { auth } from '@/lib/firebase';

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutFromGoogle() {
  // Na web, o popup não mantém uma sessão Google separada — nada a fazer.
}

/** Reautentica o utilizador atual com a conta Google (para apagar a conta). */
export async function reauthenticateWithGoogle() {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const user = auth.currentUser;
  if (!user || !credential) throw new Error('Não foi possível confirmar a conta Google');
  await reauthenticateWithCredential(user, credential);
}
