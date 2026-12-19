import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Com a app aberta: som e centro de notificações do sistema, mas o aviso visível
// é o nosso `NotificationBanner`.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: false,
    shouldShowList: true,
  }),
});

/**
 * Cria o canal Android "default" com importância alta. Tem de ser criado antes
 * de pedir permissão (a partir do Android 13 o prompt só aparece com um canal) e
 * também quando a permissão já vem dada (Android 12 e anteriores).
 */
export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Avisos',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#E30A14',
  });
}

export type NotificationPermission = 'granted' | 'denied' | 'undetermined';

export async function getNotificationPermission(): Promise<NotificationPermission> {
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return 'granted';
  // No Android 13+ uma instalação nova devolve logo "denied", mesmo sem o
  // utilizador ter escolhido: enquanto se puder perguntar, está por decidir.
  if (status === 'denied' && !(Platform.OS === 'android' && canAskAgain)) return 'denied';
  return 'undetermined';
}

export async function requestNotificationPermission(): Promise<boolean> {
  await ensureAndroidChannel();
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}
