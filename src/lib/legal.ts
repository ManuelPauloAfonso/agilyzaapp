import * as WebBrowser from 'expo-web-browser';

/** Documentos legais publicados no Notion (links públicos). */
export const LEGAL_URLS = {
  terms:
    process.env.EXPO_PUBLIC_TERMS_URL ||
    'https://skillful-food-95c.notion.site/Termos-de-Uso-42d165e1034f81a2bba8e6e8a0bcbafd',
  privacy:
    process.env.EXPO_PUBLIC_PRIVACY_URL ||
    'https://skillful-food-95c.notion.site/Pol-tica-de-Privacidade-42d165e1034f813eac18dab1af8f5560',
  cookies:
    process.env.EXPO_PUBLIC_COOKIES_URL ||
    'https://skillful-food-95c.notion.site/Pol-tica-de-Cookies-42d165e1034f81aa8f91dbeec642888c',
} as const;

export type LegalKind = keyof typeof LEGAL_URLS;

export const LEGAL_TITLES: Record<LegalKind, string> = {
  terms: 'Termos de Uso',
  privacy: 'Política de Privacidade',
  cookies: 'Política de Cookies',
};

export const CONTACT_EMAIL = 'hlvio.silva@agilyza.pt';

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
