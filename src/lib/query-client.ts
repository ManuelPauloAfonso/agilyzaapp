import NetInfo from '@react-native-community/netinfo';
import { focusManager, MutationCache, onlineManager, QueryClient } from '@tanstack/react-query';
import { AppState, type AppStateStatus, Platform } from 'react-native';
import { assertOnline } from './errors';

export const PERSIST_MAX_AGE = 24 * 60 * 60_000;

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(!!state.isConnected)),
);

function onAppStateChange(status: AppStateStatus) {
  if (Platform.OS !== 'web') focusManager.setFocused(status === 'active');
}
AppState.addEventListener('change', onAppStateChange);

export const queryClient = new QueryClient({
  // Offline, as mutações falham logo com "Sem ligação à internet" em vez de
  // ficarem em pausa (networkMode 'always' + verificação antes de escrever).
  mutationCache: new MutationCache({
    // `meta: { offlineOk: true }` deixa passar (ex.: terminar sessão).
    onMutate: (_variables, mutation) => {
      if (!mutation.meta?.offlineOk) assertOnline();
    },
  }),
  defaultOptions: {
    queries: {
      // Dados "frescos" durante 1 min; a cache persistida (24 h) mostra os
      // dados guardados quando não há rede.
      staleTime: 60_000,
      // 2 novas tentativas com backoff (1 s, 2 s… até 8 s); sem repetir erros
      // que não mudam com nova tentativa (permissões, inexistente).
      retry: (failureCount, error) => {
        const code = (error as { code?: string } | null)?.code;
        if (code === 'permission-denied' || code === 'not-found') return false;
        return failureCount < 2;
      },
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      refetchOnReconnect: true,
    },
    mutations: { retry: 0, networkMode: 'always' },
  },
});
