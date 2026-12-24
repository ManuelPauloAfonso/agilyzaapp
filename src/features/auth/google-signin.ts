import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import {
  GoogleAuthProvider,
  linkWithCredential,
  reauthenticateWithCredential,
  signInWithCredential,
  type User,
} from 'firebase/auth';
import { t } from '@/i18n';
import { auth } from '@/lib/firebase';

// Configuração global do Google Sign-In (nativo). O webClientId vem do .env.
GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
});

export async function signInWithGoogle() {
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (response.type !== 'success' || !response.data.idToken) {
      // Cancelado pelo utilizador (ou sem token) — a v17 devolve { type: 'cancelled' }.
      throw new Error(t('Início de sessão com Google cancelado'));
    }
    const credential = GoogleAuthProvider.credential(response.data.idToken);
    const result = await signInWithCredential(auth, credential);
    return result.user;
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === statusCodes.SIGN_IN_CANCELLED || code === statusCodes.IN_PROGRESS) {
      throw new Error(t('Início de sessão com Google cancelado'));
    }
    if (code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new Error(t('Serviços do Google Play indisponíveis neste dispositivo'));
    }
    // Erros do Firebase (ex.: auth/account-exists-with-different-credential)
    // ficam para o authErrorMessage traduzir.
    throw error;
  }
}

export async function signOutFromGoogle() {
  try {
    await GoogleSignin.signOut();
  } catch {
    // ignorar — pode não haver sessão Google ativa
  }
}

/**
 * Confirma o email da conta com a Google, sem depender de um email chegar: junta
 * a conta Google (tem de ser do mesmo email) e volta a entrar com ela, para o
 * token passar a contar como confirmado. A palavra-passe continua a servir.
 * Devolve `false` se a pessoa cancelar.
 */
export async function confirmEmailWithGoogle(user: User): Promise<boolean> {
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    // Para deixar escolher a conta, em vez de usar a última.
    await signOutFromGoogle();
    const response = await GoogleSignin.signIn();
    if (response.type !== 'success' || !response.data.idToken) return false;
    if (response.data.user.email.toLowerCase() !== user.email?.toLowerCase()) {
      throw new Error(t('Escolha a conta Google do email {{email}}', { email: user.email ?? '' }));
    }
    const credential = GoogleAuthProvider.credential(response.data.idToken);
    if (!user.providerData.some((p) => p.providerId === 'google.com')) {
      await linkWithCredential(user, credential);
    }
    await signInWithCredential(auth, credential);
    return true;
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === statusCodes.SIGN_IN_CANCELLED || code === statusCodes.IN_PROGRESS) return false;
    if (code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new Error(t('Serviços do Google Play indisponíveis neste dispositivo'));
    }
    throw error;
  }
}

/**
 * Reautentica o utilizador atual com a conta Google (para ações sensíveis,
 * como apagar a conta). Pede um novo idToken ao GoogleSignin.
 */
export async function reauthenticateWithGoogle() {
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (response.type !== 'success' || !response.data.idToken) {
      throw new Error(t('Início de sessão com Google cancelado'));
    }
    const user = auth.currentUser;
    if (!user) throw new Error(t('Sessão necessária'));
    const credential = GoogleAuthProvider.credential(response.data.idToken);
    await reauthenticateWithCredential(user, credential);
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === statusCodes.SIGN_IN_CANCELLED || code === statusCodes.IN_PROGRESS) {
      throw new Error(t('Início de sessão com Google cancelado'));
    }
    if (code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new Error(t('Serviços do Google Play indisponíveis neste dispositivo'));
    }
    throw error;
  }
}
