import AsyncStorage from '@react-native-async-storage/async-storage';
import { BellRing } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { dialog } from '@/components/dialog';
import { analyticsAvailable } from '@/features/analytics/client';
import { choiceOf, useConsentStore } from '@/features/analytics/consent';
import { useAuthUser } from '@/features/auth/hooks';
import { useMyProfile } from '@/features/users/hooks';
import { getLanguage, t } from '@/i18n';
import { waitForModalClose } from '@/lib/modal';

import { registerPushToken, saveLanguage } from '../api';
import {
  ensureAndroidChannel,
  getNotificationPermission,
  requestNotificationPermission,
} from '../configure';
import { getPushToken, onPushTokenRefresh } from '../token';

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
 * - Permissão já concedida → (re)regista o token FCM em silêncio em cada login
 *   e acompanha as trocas de token (`onTokenRefresh`).
 * - Permissão ainda não decidida → mostra o diálogo, no máximo 1 vez por semana.
 * - Permissão negada → não faz nada.
 */
export function NotificationSetup() {
  const { user, emailPending } = useAuthUser();
  const { data: profile } = useMyProfile();
  const uid = user?.uid;
  const profileComplete = !!uid && !emailPending && profile?.onboardingCompleted === true;

  // Uma pergunta de cada vez: a da medição vem primeiro.
  const choice = useConsentStore(choiceOf);
  const canPrompt = !analyticsAvailable || choice !== null;

  const promptedUidRef = useRef<string | null>(null);

  useEffect(() => {
    // Sem rede fica para a próxima abertura.
    if (uid && profileComplete) saveLanguage(uid, getLanguage()).catch(() => {});
  }, [uid, profileComplete]);

  useEffect(() => {
    if (!uid || !profileComplete) return;

    let cancelled = false;
    let stopRefresh: (() => void) | undefined;

    // Guarda o token e acompanha as trocas feitas pelo FCM.
    const register = async () => {
      const token = await getPushToken();
      if (cancelled) return;
      if (token) await registerPushToken(uid, token).catch(() => {});
      stopRefresh?.();
      stopRefresh = onPushTokenRefresh((next) => {
        void registerPushToken(uid, next).catch(() => {});
      });
    };

    void (async () => {
      const perm = await getNotificationPermission();
      if (cancelled) return;
      if (perm === 'granted') {
        await ensureAndroidChannel();
        await register();
        return;
      }
      if (perm === 'undetermined' && canPrompt && promptedUidRef.current !== uid) {
        promptedUidRef.current = uid;
        await waitForModalClose();
        if (!(await shouldAsk(uid))) return;
        const accepted = await dialog.info({
          icon: BellRing,
          title: t('Receba avisos de mensagens e propostas'),
          message: t('Saiba logo quando chega uma mensagem ou há novidades numa proposta.'),
          primaryLabel: t('Ativar notificações'),
          secondaryLabel: t('Agora não'),
        });
        if (accepted && !cancelled && (await requestNotificationPermission())) await register();
      }
    })();

    return () => {
      cancelled = true;
      stopRefresh?.();
    };
  }, [uid, profileComplete, canPrompt]);

  return null;
}
