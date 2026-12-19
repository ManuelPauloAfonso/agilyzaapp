import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Token atual, guardado em memória para poder ser removido no logout.
let currentToken: string | null = null;

/** projectId do EAS, necessário para `getExpoPushTokenAsync`. */
export function getEasProjectId(): string | undefined {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  // Sem projeto EAS ligado (`eas init` ainda não correu) não há push.
  return projectId || undefined;
}

/**
 * Obtém o token de push do Expo. Devolve `null` na web, em simuladores ou
 * quando não há projectId configurado.
 */
export async function getExpoPushToken(): Promise<string | null> {
  if (Platform.OS === 'web' || !Device.isDevice) return null;
  const projectId = getEasProjectId();
  if (!projectId) return null;

  try {
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    currentToken = token;
    return token;
  } catch (error) {
    // Ex.: Android sem google-services.json. Nunca bloqueia a app.
    if (__DEV__) console.warn('[push] Não foi possível obter o token:', error);
    return null;
  }
}

export function getCurrentPushToken(): string | null {
  return currentToken;
}
