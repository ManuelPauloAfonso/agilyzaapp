import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import {
  OAuthProvider,
  reauthenticateWithCredential,
  revokeAccessToken,
  signInWithCredential,
  updateProfile,
} from 'firebase/auth';
import { Platform } from 'react-native';
import { t } from '@/i18n';
import { auth } from '@/lib/firebase';

const CANCELLED = t('Início de sessão com Apple cancelado');

/** Sign in with Apple só existe no iOS (lançamento só iOS). */
export async function isAppleSignInAvailable(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  try {
    return await AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

/** Nonce aleatório: o hash SHA-256 vai para a Apple, o valor original para o Firebase. */
async function createNonce() {
  const bytes = Crypto.getRandomBytes(32);
  const rawNonce = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  return { rawNonce, hashedNonce };
}

async function requestAppleCredential() {
  const { rawNonce, hashedNonce } = await createNonce();
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
    if (!credential.identityToken) {
      throw new Error(t('A Apple não devolveu um token de sessão. Tente de novo'));
    }
    const firebaseCredential = new OAuthProvider('apple.com').credential({
      idToken: credential.identityToken,
      rawNonce,
    });
    return { apple: credential, firebaseCredential };
  } catch (error) {
    if ((error as { code?: string })?.code === 'ERR_REQUEST_CANCELED') {
      throw new Error(CANCELLED);
    }
    throw error;
  }
}

/**
 * Entra com a Apple. Um utilizador novo segue o mesmo fluxo do Google: sem
 * `users/{uid}`, o layout leva-o a escolher o tipo de conta (account-type).
 * Aceita emails privaterelay (@privaterelay.appleid.com) como qualquer outro.
 */
export async function signInWithApple() {
  const { apple, firebaseCredential } = await requestAppleCredential();
  const result = await signInWithCredential(auth, firebaseCredential);

  // A Apple só envia o nome no 1.º login: guarda-o já no perfil do Firebase
  // (o account-type usa o displayName para criar users/{uid}).
  const fullName = [apple.fullName?.givenName, apple.fullName?.familyName]
    .filter(Boolean)
    .join(' ')
    .trim();
  if (fullName && !result.user.displayName) {
    await updateProfile(result.user, { displayName: fullName }).catch(() => {});
  }
  return result.user;
}

/**
 * Reautentica com a Apple antes de apagar a conta e revoga o token da Apple
 * (exigência da App Store: apagar a conta tem de revogar o Sign in with Apple).
 */
export async function reauthenticateAndRevokeApple(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error(t('Sessão necessária'));

  const { apple, firebaseCredential } = await requestAppleCredential();
  await reauthenticateWithCredential(user, firebaseCredential);
  if (apple.authorizationCode) {
    await revokeAccessToken(auth, apple.authorizationCode);
  }
}
