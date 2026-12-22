import notifee, { EventType } from '@notifee/react-native';
import {
  getInitialNotification,
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
} from '@react-native-firebase/messaging';
import { type Href, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { useNotificationBannerStore } from './banner-store';
import { notificationHref } from './routes';

type NotificationData = Record<string, unknown> | undefined;

// No iOS o mesmo toque pode chegar pelo RNFirebase e pelo notifee (que trata os
// toques em notificações remotas): ignora o mesmo destino repetido em 3 s.
let lastOpened: { href: string; at: number } | null = null;
function isRepeated(href: string): boolean {
  const now = Date.now();
  const repeated = lastOpened?.href === href && now - lastOpened.at < 3000;
  lastOpened = { href, at: now };
  return repeated;
}

/**
 * Com a app aberta, mostra a notificação no `NotificationBanner`.
 *
 * Abre o ecrã certo quando o utilizador toca numa notificação, com base em
 * `data.type` e nos ids (`routes.ts`). É chamado uma vez no `_layout` raiz.
 *
 * `enabled` só fica `true` com os ecrãs montados e a sessão completa: se a app
 * estava fechada, o toque fica à espera (os destinos exigem sessão).
 */
export function useNotificationObserver(enabled: boolean) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    const messaging = getMessaging();
    const open = (data: NotificationData) => {
      const href = notificationHref(data);
      if (href && !isRepeated(href)) setPending(href);
    };

    // App aberta: o nosso banner em vez do aviso do sistema.
    const unsubscribeMessage = onMessage(messaging, (message) => {
      const title = message.notification?.title;
      if (!title) return;
      useNotificationBannerStore.getState().show({
        id: message.messageId ?? String(Date.now()),
        title,
        body: message.notification?.body ?? undefined,
        url: notificationHref(message.data),
      });
    });

    // Toque com a app em segundo plano (RNFirebase) ou aberta (notifee, iOS).
    const unsubscribeOpened = onNotificationOpenedApp(messaging, (message) => open(message.data));
    const unsubscribeNotifee = notifee.onForegroundEvent(({ type, detail }) => {
      if (type === EventType.PRESS) open(detail.notification?.data);
    });

    // Toque que abriu a app a partir de fechada.
    void getInitialNotification(messaging).then((message) => message && open(message.data));
    void notifee
      .getInitialNotification()
      .then((initial) => initial && open(initial.notification.data));

    return () => {
      unsubscribeMessage();
      unsubscribeOpened();
      unsubscribeNotifee();
    };
  }, []);

  useEffect(() => {
    if (!enabled || !pending) return;
    setPending(null);
    router.push(pending as Href);
  }, [enabled, pending, router]);
}
