// Na web não há notificações push nativas — nada a fazer.

export async function ensureAndroidChannel(): Promise<void> {}

export type NotificationPermission = 'granted' | 'denied' | 'undetermined';

export async function getNotificationPermission(): Promise<NotificationPermission> {
  return 'denied';
}

export async function requestNotificationPermission(): Promise<boolean> {
  return false;
}
