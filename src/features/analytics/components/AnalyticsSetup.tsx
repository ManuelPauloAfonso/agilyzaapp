import { useSegments } from 'expo-router';
import { ChartNoAxesColumn } from 'lucide-react-native';
import { useEffect } from 'react';
import { dialog } from '@/components/dialog';
import { useMyProfile } from '@/features/users/hooks';
import { t } from '@/i18n';

import { analyticsAvailable, applyConsent, sendAccountType, sendScreen } from '../client';
import { choiceOf, useConsentStore } from '../consent';
import { screenName } from '../events';

/** Deixa a animação de abertura acabar antes de perguntar. */
const ASK_AFTER_MS = 1500;

/**
 * Pergunta uma única vez se pode medir, na página inicial, e só depois regista os
 * ecrãs. Fechar sem responder conta como não. Muda-se em "Privacidade e dados".
 */
export function AnalyticsSetup() {
  const segments = useSegments();
  const { data: profile } = useMyProfile();
  const hydrated = useConsentStore((s) => s.hydrated);
  const choice = useConsentStore(choiceOf);
  const screen = screenName(segments);
  const accountType = profile?.accountType ?? null;
  const ask = analyticsAvailable && hydrated && choice === null && segments[0] === '(tabs)';

  useEffect(() => {
    if (!ask) return;
    const timer = setTimeout(async () => {
      const granted = await dialog.info({
        icon: ChartNoAxesColumn,
        title: t('Ajuda-nos a melhorar a app?'),
        message: t(
          'Com o Google Analytics, medimos os ecrãs que usa e o que falha. Sem publicidade. Pode mudar no menu.',
        ),
        primaryLabel: t('Aceitar'),
        secondaryLabel: t('Não aceitar'),
      });
      useConsentStore.getState().decide(granted);
    }, ASK_AFTER_MS);
    return () => clearTimeout(timer);
  }, [ask]);

  useEffect(() => {
    if (hydrated && choice !== null) applyConsent(choice);
  }, [hydrated, choice]);

  useEffect(() => {
    if (choice) sendAccountType(accountType);
  }, [choice, accountType]);

  useEffect(() => {
    if (choice) sendScreen(screen);
  }, [choice, screen]);

  return null;
}
