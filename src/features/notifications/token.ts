import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Token atual, guardado em memória para poder ser removido no logout.
let currentToken: string | null = null;

/** projectId do EAS, necessário para `getExpoPushTokenAsync`. */
export function getEasProjectId(): string | undefined {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  // Placeholder do template (ainda sem projeto EAS): sem projectId real não há push.
  if (!projectId || projectId === 'YOUR_EAS_PROJECT_ID') return undefined;
  return projectId;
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
  } catch {
    return null;
  }
}

export function getCurrentPushToken(): string | null {
  return currentToken;
}
