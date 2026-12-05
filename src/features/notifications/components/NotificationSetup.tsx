import { Bell } from 'lucide-react-native';
import { useEffect, useRef } from 'react';

import { dialog } from '@/components/dialog';
import { useAuthUser } from '@/features/auth/hooks';
import { useMyProfile } from '@/features/users/hooks';

import { registerPushToken } from '../api';
import { getNotificationPermission, requestNotificationPermission } from '../configure';
import { getExpoPushToken } from '../token';

/**
 * Pede a permissão de notificações apenas depois do login (perfil completo),
 * com um diálogo explicativo — nunca no arranque.
 *
 * - Permissão já concedida → (re)regista o token em silêncio em cada login.
 * - Permissão ainda não decidida → mostra o diálogo uma vez por utilizador.
 * - Permissão negada → não faz nada.
 */
export function NotificationSetup() {
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const uid = user?.uid;
  const profileComplete = !!uid && profile?.onboardingCompleted === true;

  const promptedUidRef = useRef<string | null>(null);

  useEffect(() => {
    if (!uid || !profileComplete) return;

    const enable = async () => {
      const ok = await requestNotificationPermission();
      if (!ok) return;
      const token = await getExpoPushToken();
      if (token) await registerPushToken(uid, token).catch(() => {});
    };

    void (async () => {
      const perm = await getNotificationPermission();
      if (perm === 'granted') {
        const token = await getExpoPushToken();
        if (token) await registerPushToken(uid, token).catch(() => {});
        return;
      }
      if (perm === 'undetermined' && promptedUidRef.current !== uid) {
        promptedUidRef.current = uid;
        const accepted = await dialog.info({
          icon: Bell,
          title: 'Receba avisos de mensagens e pedidos',
          message:
            'Ative as notificações para saber quando recebe mensagens novas ou quando há novidades nos seus pedidos e reservas.',
          primaryLabel: 'Ativar notificações',
          secondaryLabel: 'Agora não',
        });
        if (accepted) await enable();
      }
    })();
  }, [uid, profileComplete]);

  return null;
}
