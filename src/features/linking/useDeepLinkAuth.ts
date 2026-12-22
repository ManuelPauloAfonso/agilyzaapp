import { useEffect } from 'react';

import { settleIncomingLink, useDeepLinkStore } from './store';

/**
 * Links que exigem conta (chat, reserva) com a app sem sessão completa: guarda
 * o destino como ação pendente. O `Stack.Protected` mostra o login e o
 * `AuthFlowHandler` abre o destino quando a sessão fica completa.
 * `ready` = já se sabe a sessão e o perfil.
 */
export function useDeepLinkAuth(ready: boolean, sessionComplete: boolean) {
  const incoming = useDeepLinkStore((s) => s.incoming);

  useEffect(() => {
    if (ready && incoming) settleIncomingLink(sessionComplete);
  }, [ready, incoming, sessionComplete]);
}
