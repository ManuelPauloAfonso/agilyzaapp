import { getMessaging, getToken, onTokenRefresh } from '@react-native-firebase/messaging';

// Token atual, guardado em memória para poder ser removido no logout.
let currentToken: string | null = null;

/**
 * Obtém o token FCM deste dispositivo. Devolve `null` se não for possível
 * (ex.: simulador sem APNs, falta do ficheiro de configuração do Firebase).
 */
export async function getPushToken(): Promise<string | null> {
  try {
    const token = await getToken(getMessaging());
    currentToken = token;
    if (__DEV__) console.log('[push] Token FCM:', token);
    return token;
  } catch (error) {
    // Nunca bloqueia a app.
    if (__DEV__) console.warn('[push] Não foi possível obter o token:', error);
    return null;
  }
}

/** Avisa quando o FCM troca o token deste dispositivo. Devolve a função para parar. */
export function onPushTokenRefresh(listener: (token: string) => void): () => void {
  return onTokenRefresh(getMessaging(), (token) => {
    currentToken = token;
    listener(token);
  });
}

export function getCurrentPushToken(): string | null {
  return currentToken;
}
