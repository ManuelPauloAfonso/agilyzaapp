import * as Notifications from 'expo-notifications';
import { type Href, useRouter } from 'expo-router';
import { useEffect } from 'react';

import { useNotificationBannerStore } from './banner-store';

/**
 * Com a app aberta, mostra a notificação no `NotificationBanner`.
 *
 * Abre o ecrã certo quando o utilizador toca numa notificação, usando o campo
 * `data.url` do payload. É chamado uma vez no `_layout` raiz.
 *
 * `enabled` só fica `true` com os ecrãs montados e a sessão completa: se a app
 * estava fechada, o toque fica à espera (os destinos exigem sessão).
 */
export function useNotificationObserver(enabled: boolean) {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener(({ request }) => {
      const { title, body, data } = request.content;
      if (!title) return;
      useNotificationBannerStore.getState().show({
        id: request.identifier,
        title,
        body: body ?? undefined,
        url: typeof data?.url === 'string' ? data.url : undefined,
      });
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!enabled || !response) return;
    const url = response.notification.request.content.data?.url;
    // Limpa antes de navegar, para o mesmo toque não abrir o ecrã outra vez.
    Notifications.clearLastNotificationResponse();
    if (typeof url === 'string') router.push(url as Href);
  }, [enabled, response, router]);
}
