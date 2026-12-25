import NetInfo from '@react-native-community/netinfo';
import {
  focusManager,
  MutationCache,
  onlineManager,
  QueryCache,
  QueryClient,
} from '@tanstack/react-query';
import { AppState, type AppStateStatus, Platform } from 'react-native';
import { type TrackMeta, track, trackFailure } from '@/features/analytics/track';
import { assertOnline, isFinalError } from './errors';
import { restartFirestore } from './firestore-connection';

/** Sem dados nenhuns, volta a tentar sozinha com este intervalo. */
const RETRY_EMPTY_MS = 15_000;

export const PERSIST_MAX_AGE = 24 * 60 * 60_000;

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(!!state.isConnected)),
);

onlineManager.subscribe((online) => {
  if (online) void restartFirestore();
});

function onAppStateChange(status: AppStateStatus) {
  if (Platform.OS !== 'web') focusManager.setFocused(status === 'active');
}
AppState.addEventListener('change', onAppStateChange);

const trackOf = (mutation: { meta?: Record<string, unknown> }) =>
  mutation.meta?.track as TrackMeta | undefined;

export const queryClient = new QueryClient({
  // O Firestore não chegou ao servidor: a próxima tentativa usa uma ligação nova.
  queryCache: new QueryCache({
    onError: (error) => {
      const { code } = error as { code?: string };
      if (code === 'unavailable' && onlineManager.isOnline()) void restartFirestore();
    },
  }),
  // Offline, as mutações falham logo com "Sem ligação à internet" em vez de
  // ficarem em pausa (networkMode 'always' + verificação antes de escrever).
  mutationCache: new MutationCache({
    // `meta: { offlineOk: true }` deixa passar (ex.: terminar sessão).
    onMutate: (_variables, mutation) => {
      if (!mutation.meta?.offlineOk) assertOnline();
    },
    // `meta: tracked('evento')`: medição, só com consentimento.
    onSuccess: (_data, variables, _result, mutation) => {
      const meta = trackOf(mutation);
      if (meta) track(meta.event, meta.params?.(variables));
    },
    onError: (error, _variables, _result, mutation) => {
      const meta = trackOf(mutation);
      if (meta) trackFailure(meta.event, error);
    },
  }),
  defaultOptions: {
    queries: {
      // Dados "frescos" durante 1 min; a cache persistida (24 h) mostra os
      // dados guardados quando não há rede.
      staleTime: 60_000,
      // 2 novas tentativas com backoff (1 s, 2 s… até 8 s); sem repetir erros
      // que não mudam com nova tentativa (permissões, inexistente).
      retry: (failureCount, error) => !isFinalError(error) && failureCount < 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      refetchOnReconnect: true,
      // Falhou e não há nada para mostrar (skeletons no ecrã): tenta de novo.
      refetchInterval: ({ state }) =>
        state.status === 'error' && state.data === undefined && !isFinalError(state.error)
          ? RETRY_EMPTY_MS
          : false,
    },
    mutations: { retry: 0, networkMode: 'always' },
  },
});
