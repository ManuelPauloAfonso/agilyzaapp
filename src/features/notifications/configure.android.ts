import notifee, { AndroidImportance } from '@notifee/react-native';
import { AuthorizationStatus, getMessaging, hasPermission } from '@react-native-firebase/messaging';
import { PermissionsAndroid, Platform } from 'react-native';
import { t } from '@/i18n';

/** Canal usado pelas notificações (o servidor envia `channelId: 'default'`). */
const CHANNEL_ID = 'default';

/**
 * Cria o canal "default" com importância alta, para as notificações aparecerem
 * no topo do ecrã. O notifee só é usado para isto. Tem de ser criado antes de
 * pedir permissão (a partir do Android 13 o prompt só aparece com um canal) e
 * também quando a permissão já vem dada.
 */
export async function ensureAndroidChannel(): Promise<void> {
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: t('Avisos'),
    importance: AndroidImportance.HIGH,
    sound: 'default',
    vibration: true,
    vibrationPattern: [250, 250, 250, 250],
    lights: true,
    lightColor: '#E30A14',
  });
}

export type NotificationPermission = 'granted' | 'denied' | 'undetermined';

/** Android 13+ pede POST_NOTIFICATIONS; antes disso as notificações vêm ligadas. */
const needsRuntimePermission = Number(Platform.Version) >= 33;

async function notificationsEnabled(): Promise<boolean> {
  return (await hasPermission(getMessaging())) === AuthorizationStatus.AUTHORIZED;
}

export async function getNotificationPermission(): Promise<NotificationPermission> {
  if (!needsRuntimePermission) return (await notificationsEnabled()) ? 'granted' : 'denied';
  // Numa instalação nova o Android não distingue "por decidir" de "recusado":
  // enquanto não estiver dada, tratamos como por decidir (o convite tem limite
  // de 1 vez por semana e o pedido devolve logo "não" se estiver bloqueada).
  const granted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  return granted ? 'granted' : 'undetermined';
}

export async function requestNotificationPermission(): Promise<boolean> {
  await ensureAndroidChannel();
  if (!needsRuntimePermission) return notificationsEnabled();
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
  );
  return result === PermissionsAndroid.RESULTS.GRANTED;
}
