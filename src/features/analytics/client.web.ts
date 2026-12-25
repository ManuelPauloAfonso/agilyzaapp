import type { EventName, EventParams } from './events';

/** Na web a app não mede nada, por isso também não pergunta. */
export const analyticsAvailable: boolean = false;

export const sendEvent = (_name: EventName, _params?: EventParams) => {};
export const sendScreen = (_name: string) => {};
export const sendAccountType = (_type: string | null) => {};
export const forgetDevice = () => {};
export const applyConsent = (_granted: boolean) => {};
