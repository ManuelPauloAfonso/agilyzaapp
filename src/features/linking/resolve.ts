/**
 * Links externos da app (emails, notificações, partilhas):
 *
 *   https://agilyza.pt/app/<caminho>   (Universal Link; abre a app se instalada)
 *   agilyza://app/<caminho>            (esquema próprio; mesmo caminho)
 *
 * e o ecrã interno (Expo Router) a que cada um corresponde. Sem dependências de
 * React Native para poder ser testado com `node --test` (`resolve.test.ts`).
 */

export const APP_DOMAIN = 'agilyza.pt';
export const WEB_ORIGIN = `https://${APP_DOMAIN}`;
/** Esquema principal + os antigos (links já partilhados continuam a abrir). */
export const APP_SCHEMES = ['agilyza', 'agyliza', 'agylizaapp'] as const;
export const APP_PREFIX = '/app';

export type AppLink = {
  /** Rota interna do Expo Router (com query, se houver). */
  href: string;
  /** O ecrã exige sessão e perfil completo. */
  requiresAuth: boolean;
};

/** Ids do Firestore: letras, números, `_` e `-` (ex.: `quarto1_uid`). */
const ID = /^[A-Za-z0-9_-]{1,128}$/;

/** Rota interna para quando o link é da app mas não corresponde a nada. */
export const NOT_FOUND_HREF = '/link-invalido';

/** Modos dos links de ação do Firebase Auth que a app trata. */
export const EMAIL_ACTION_MODES = [
  'verifyEmail',
  'resetPassword',
  'recoverEmail',
  'verifyAndChangeEmail',
] as const;
export type EmailActionMode = (typeof EMAIL_ACTION_MODES)[number];

export const isEmailActionMode = (value: unknown): value is EmailActionMode =>
  typeof value === 'string' && (EMAIL_ACTION_MODES as readonly string[]).includes(value);

/**
 * Caminho de um link externo (`/app/...`) para a rota interna. `segments` são
 * as partes depois de `/app`; `query` os parâmetros do link.
 */
function mapAppPath(segments: string[], query: URLSearchParams): AppLink | null {
  const [section, id, ...rest] = segments;
  const single = (requiresAuth: boolean, to: (id: string) => string): AppLink | null =>
    id && rest.length === 0 && ID.test(id) ? { href: to(id), requiresAuth } : null;

  switch (section) {
    case 'quarto':
      return single(false, (roomId) => `/room/${roomId}`);
    case 'chat':
      return single(true, (conversationId) => `/conversations/${conversationId}`);
    case 'mensagens':
      return id ? null : { href: '/messages', requiresAuth: true };
    case 'match':
      // Sem id: os matches do estudante; com o quarto: os estudantes compatíveis.
      return id
        ? single(true, (roomId) => `/match/${roomId}`)
        : { href: '/match', requiresAuth: true };
    case 'casa':
      return id ? null : { href: '/my-home', requiresAuth: true };
    case 'residentes':
      return single(true, (roomId) => `/residents/${roomId}`);
    case 'reserva':
      return single(true, (bookingId) => `/reservation/${bookingId}`);
    case 'auth': {
      if (id !== 'acao' || rest.length > 0) return null;
      const mode = query.get('mode');
      const oobCode = query.get('oobCode');
      if (!isEmailActionMode(mode) || !oobCode) return null;
      const params = new URLSearchParams({ mode, oobCode });
      return { href: `/email-action?${params.toString()}`, requiresAuth: false };
    }
    default:
      return null;
  }
}

const splitPath = (pathname: string) =>
  pathname
    .split('/')
    .filter(Boolean)
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    });

/**
 * Resolve um link externo. Devolve:
 * - `AppLink` se for um link `/app/...` válido;
 * - `{ href: NOT_FOUND_HREF }` se for `/app/...` mas não corresponder a nada;
 * - `null` se não for um link `/app/...` (ex.: `agilyza://room/x` antigo, ou um
 *   caminho interno), para o Router o tratar como sempre.
 *
 * Aceita URL completo (`https://agilyza.pt/app/...`, `agilyza://app/...`) ou só
 * o caminho (`/app/chat/abc`, como em `data.url` das notificações).
 */
export function resolveAppLink(input: string): AppLink | null {
  const raw = input.trim();
  if (!raw) return null;

  let segments: string[];
  let query: URLSearchParams;

  if (raw.startsWith('/')) {
    const url = new URL(raw, WEB_ORIGIN);
    segments = splitPath(url.pathname);
    query = url.searchParams;
  } else {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      return null;
    }
    const scheme = url.protocol.replace(/:$/, '').toLowerCase();
    query = url.searchParams;

    if (scheme === 'https' || scheme === 'http') {
      const host = url.hostname.toLowerCase();
      if (host !== APP_DOMAIN && host !== `www.${APP_DOMAIN}`) return null;
      segments = splitPath(url.pathname);
    } else if ((APP_SCHEMES as readonly string[]).includes(scheme)) {
      // agilyza://app/chat/x → host "app", caminho "/chat/x". Também aceita
      // agilyza:///app/chat/x (sem host).
      segments = [...(url.hostname ? [url.hostname] : []), ...splitPath(url.pathname)];
    } else {
      return null;
    }
  }

  if (segments[0] !== APP_PREFIX.slice(1)) return null;
  return mapAppPath(segments.slice(1), query) ?? { href: NOT_FOUND_HREF, requiresAuth: false };
}

/** Link externo (https) para um caminho da app, ex.: `appUrl('/quarto/abc')`. */
export const appUrl = (path: string): string =>
  `${WEB_ORIGIN}${APP_PREFIX}${path.startsWith('/') ? path : `/${path}`}`;

/**
 * O que fazer com um link que chegou: abrir já, ou guardar o destino e mostrar
 * o login (só quando o ecrã exige conta e a sessão não está completa).
 */
export function deepLinkStep(link: AppLink, sessionComplete: boolean): 'open' | 'login' {
  return link.requiresAuth && !sessionComplete ? 'login' : 'open';
}
