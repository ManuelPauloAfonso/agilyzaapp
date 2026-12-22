import { resolveAppLink } from '@/features/linking/resolve';
import { useDeepLinkStore } from '@/features/linking/store';

/**
 * Reescreve os links externos (`https://agilyza.pt/app/...` e
 * `agilyza://app/...`) para as rotas internas. Ver `features/linking/resolve.ts`.
 * Os restantes (links antigos `agyliza://room/x`, caminhos internos) seguem
 * como estão.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    const link = resolveAppLink(path);
    if (!link) return path;
    if (link.requiresAuth) useDeepLinkStore.getState().setIncoming(link);
    return link.href;
  } catch {
    return path;
  }
}
