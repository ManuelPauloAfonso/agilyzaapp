import {
  getAnalytics,
  logEvent,
  logScreenView,
  resetAnalyticsData,
  setAnalyticsCollectionEnabled,
  setConsent,
  setUserProperty,
} from '@react-native-firebase/analytics';

import type { EventName, EventParams } from './events';

/**
 * Google Analytics do Firebase. Vem desligado de origem (`react-native` no
 * firebase.json) e sem identificador de publicidade. Na web não existe
 * (`client.web.ts`). Nada disto pode estragar a app: os erros ficam aqui.
 */
export const analyticsAvailable: boolean = true;

const quiet = (run: () => unknown) => {
  try {
    void Promise.resolve(run()).catch(() => {});
  } catch (error) {
    if (__DEV__) console.warn('[analytics]', error);
  }
};

export const sendEvent = (name: EventName, params?: EventParams) =>
  quiet(() => logEvent(getAnalytics(), name as string, params));

export const sendScreen = (name: string) =>
  quiet(() => logScreenView(getAnalytics(), { screen_name: name, screen_class: name }));

export const sendAccountType = (type: string | null) =>
  quiet(() => setUserProperty(getAnalytics(), 'account_type', type));

/** Novo identificador ao acaso: o que vier a seguir não se liga ao que está para trás. */
export const forgetDevice = () => quiet(() => resetAnalyticsData(getAnalytics()));

export function applyConsent(granted: boolean) {
  quiet(async () => {
    const analytics = getAnalytics();
    await setConsent(analytics, {
      analytics_storage: granted,
      // Sem publicidade, aceite ou não.
      ad_storage: false,
      ad_user_data: false,
      ad_personalization: false,
    });
    await setAnalyticsCollectionEnabled(analytics, granted);
  });
}
