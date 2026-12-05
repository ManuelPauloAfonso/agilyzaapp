import * as Notifications from 'expo-notifications';
import { type Href, useRouter } from 'expo-router';
import { useEffect } from 'react';

/**
 * Abre o ecrã certo quando o utilizador toca numa notificação, usando o campo
 * `data.url` do payload. É chamado uma vez no `_layout` raiz.
 */
export function useNotificationObserver() {
  const router = useRouter();

  useEffect(() => {
    function redirect(data: unknown) {
      const url = (data as { url?: unknown } | null | undefined)?.url;
      if (typeof url === 'string') {
        router.push(url as Href);
      }
    }

    // Notificação que abriu a app (cold start).
    const last = Notifications.getLastNotificationResponse();
    if (last?.notification) {
      redirect(last.notification.request.content.data);
      Notifications.clearLastNotificationResponse();
    }

    // Toque numa notificação com a app a correr (primeiro/segundo plano).
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      redirect(response.notification.request.content.data);
    });

    return () => subscription.remove();
  }, [router]);
}
