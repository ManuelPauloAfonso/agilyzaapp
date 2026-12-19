import AsyncStorage from '@react-native-async-storage/async-storage';
import { BellRing } from 'lucide-react-native';
import { useEffect, useRef } from 'react';

import { dialog } from '@/components/dialog';
import { useAuthUser } from '@/features/auth/hooks';
import { useMyProfile } from '@/features/users/hooks';

import { registerPushToken } from '../api';
import {
  ensureAndroidChannel,
  getNotificationPermission,
  requestNotificationPermission,
} from '../configure';
import { getExpoPushToken } from '../token';

/** Depois de "Agora não" (ou de recusar), só volta a perguntar passado este tempo. */
const ASK_AGAIN_MS = 7 * 24 * 60 * 60 * 1000;

/** `true` se já passou tempo suficiente desde o último convite; regista o novo. */
async function shouldAsk(uid: string): Promise<boolean> {
  const key = `notifications:asked:${uid}`;
  const last = Number(await AsyncStorage.getItem(key).catch(() => null));
  if (last && Date.now() - last < ASK_AGAIN_MS) return false;
  await AsyncStorage.setItem(key, String(Date.now())).catch(() => {});
  return true;
}

/**
 * Pede a permissão de notificações apenas depois do login (perfil completo),
 * com um diálogo explicativo — nunca no arranque.
 *
 * - Permissão já concedida → (re)regista o token em silêncio em cada login.
 * - Permissão ainda não decidida → mostra o diálogo, no máximo 1 vez por semana.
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
        await ensureAndroidChannel();
        const token = await getExpoPushToken();
        if (token) await registerPushToken(uid, token).catch(() => {});
        return;
      }
      if (perm === 'undetermined' && promptedUidRef.current !== uid) {
        promptedUidRef.current = uid;
        if (!(await shouldAsk(uid))) return;
        const accepted = await dialog.info({
          icon: BellRing,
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
