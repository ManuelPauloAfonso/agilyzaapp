import * as WebBrowser from 'expo-web-browser';
import { WEB_ORIGIN } from '@/features/linking/resolve';
import { t } from '@/i18n';

/** Documentos legais no site (agilyza.pt, repositório `agilyza`). */
export const LEGAL_URLS = {
  terms: `${WEB_ORIGIN}/termos`,
  privacy: `${WEB_ORIGIN}/privacidade`,
  cookies: `${WEB_ORIGIN}/cookies`,
} as const;

export type LegalKind = keyof typeof LEGAL_URLS;

export const LEGAL_TITLES: Record<LegalKind, string> = {
  terms: t('Termos de Uso'),
  privacy: t('Política de Privacidade'),
  cookies: t('Política de Cookies'),
};

export const CONTACT_EMAIL = 'hello@agilyza.pt';

// Cores do tema (primary-500 e typography-0): o expo-web-browser só aceita
// strings de cor, não classes.
const PRIMARY = '#E30A14';
const ON_PRIMARY = '#FFFFFF';

/** Abre um documento legal no navegador da app (Safari View Controller no iOS). */
export function openLegal(kind: LegalKind) {
  return WebBrowser.openBrowserAsync(LEGAL_URLS[kind], {
    toolbarColor: PRIMARY,
    controlsColor: ON_PRIMARY,
    dismissButtonStyle: 'close',
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
  }).catch(() => null);
}
