import { defineSecret } from 'firebase-functions/params';

export const REGION = 'europe-west1';

/** Chave da Resend: `firebase functions:secrets:set RESEND_API_KEY`. */
export const RESEND_API_KEY = defineSecret('RESEND_API_KEY');

export const EMAIL_FROM = 'Agilyza <noreply@agilyza.pt>';
export const EMAIL_REPLY_TO = 'hello@agilyza.pt';

/**
 * Página do Hosting que abre a app no ecrã certo (`hosting/abrir/`). Os clientes
 * de email removem links `agyliza://`, por isso os botões passam por aqui.
 */
export const OPEN_APP_URL = 'https://agyliza-app.web.app/abrir/';

/** Link de um botão de email para um ecrã da app (ex.: `/requests/abc`). */
export const appLink = (path: string): string => `${OPEN_APP_URL}?p=${encodeURIComponent(path)}`;
