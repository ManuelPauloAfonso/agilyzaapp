// iOS (o Android está em `configure.android.ts` e a web em `configure.web.ts`).
import {
  AuthorizationStatus,
  getMessaging,
  hasPermission,
  requestPermission,
} from '@react-native-firebase/messaging';

/** Só existe no Android. */
export async function ensureAndroidChannel(): Promise<void> {}

export type NotificationPermission = 'granted' | 'denied' | 'undetermined';

function isAuthorized(status: number): boolean {
  return status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL;
}

export async function getNotificationPermission(): Promise<NotificationPermission> {
  const status = await hasPermission(getMessaging());
  if (isAuthorized(status)) return 'granted';
  if (status === AuthorizationStatus.NOT_DETERMINED) return 'undetermined';
  return 'denied';
}

export async function requestNotificationPermission(): Promise<boolean> {
  return isAuthorized(await requestPermission(getMessaging()));
}
