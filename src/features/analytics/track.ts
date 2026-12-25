import { isCancelledError, isOfflineError } from '@/lib/errors';

import { sendEvent } from './client';
import { choiceOf, useConsentStore } from './consent';
import { type EventName, type EventParams, errorCode } from './events';

export const canTrack = (): boolean => choiceOf(useConsentStore.getState()) === true;

/** Regista uma ação. Sem consentimento não faz nada. */
export function track(name: EventName, params?: EventParams) {
  if (canTrack()) sendEvent(name, params);
}

export function trackFailure(action: EventName, error: unknown) {
  if (isCancelledError(error)) return;
  track('action_failed', { action, code: isOfflineError(error) ? 'offline' : errorCode(error) });
}

export type TrackMeta = { event: EventName; params?: (variables: unknown) => EventParams };

/**
 * Para o `meta` de uma mutação: o `MutationCache` regista-a quando corre bem e
 * quando falha. `params` só com escolhas fechadas e números.
 */
export const tracked = <V>(event: EventName, params?: (variables: V) => EventParams) => ({
  track: { event, params: params as TrackMeta['params'] } satisfies TrackMeta,
});
