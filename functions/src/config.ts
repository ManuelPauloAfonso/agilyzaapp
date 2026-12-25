import { defineSecret } from 'firebase-functions/params';

import { type Lang, say } from './lang';

export const REGION = 'europe-west1';

/** Chave da Resend: `firebase functions:secrets:set RESEND_API_KEY`. */
export const RESEND_API_KEY = defineSecret('RESEND_API_KEY');

export const EMAIL_FROM = 'Agilyza <noreply@agilyza.pt>';
export const EMAIL_REPLY_TO = 'hello@agilyza.pt';

/**
 * Links para a app: `https://agilyza.pt/app/<caminho>`. Com a app instalada, o
 * iPhone abre-a no ecrã certo (Universal Link, ficheiro
 * `/.well-known/apple-app-site-association` do site); sem a app, o site mostra a
 * página "Abrir na Agilyza". Os caminhos são os de `src/features/linking/resolve.ts`
 * da app: `/quarto/<id>`, `/chat/<id>`, `/reserva/<id>`, `/match/<quarto>`, `/casa`, `/residentes/<quarto>`, `/mensagens`, `/auth/acao`.
 *
 * O click tracking da Resend tem de estar desligado no domínio: reescreve os
 * links para um domínio da Resend e o iPhone deixa de abrir a app.
 */
export const APP_URL = 'https://agilyza.pt/app';

/** Link de email ou push para um ecrã da app (ex.: `appLink('/chat/abc')`). */
export const appLink = (path: string): string =>
  `${APP_URL}${path.startsWith('/') ? path : `/${path}`}`;

/** Caminho (sem domínio) para `data.url` das notificações, ex.: `/app/chat/abc`. */
export const appPath = (path: string): string => new URL(appLink(path)).pathname;

/**
 * Link de ação do Firebase Auth (confirmar email, repor palavra-passe…) com o
 * destino trocado para a app (`/app/auth/acao`), mantendo `mode`, `oobCode`,
 * `apiKey` e `lang`. Assim os nossos emails abrem a app mesmo antes de o URL de
 * ação ser mudado na consola do Firebase.
 */
export function authActionLink(firebaseLink: string, lang: Lang = 'pt'): string {
  const source = new URL(firebaseLink);
  const target = new URL(appLink('/auth/acao'));
  for (const key of ['mode', 'oobCode', 'apiKey', 'lang']) {
    const value = source.searchParams.get(key);
    if (value) target.searchParams.set(key, value);
  }
  target.searchParams.set('lang', say(lang, 'pt-PT', 'en'));
  return target.toString();
}
