import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { safeAsyncStorage } from '@/lib/safe-storage';

const MAX_RECENT_SEARCHES = 5;

type RecentSearchesStore = {
  searches: string[];
  addSearch: (query: string) => void;
  clearSearches: () => void;
};

/**
 * Pesquisas recentes (máx. 5), persistidas no dispositivo. Não guarda filtros:
 * esses vivem nos parâmetros da rota `/search`.
 */
export const useRecentSearches = create<RecentSearchesStore>()(
  persist(
    (set) => ({
      searches: [],
      addSearch: (query) => {
        const value = query.trim();
        if (!value) return;

        set((state) => {
          const normalized = value.toLowerCase();
          const next = [
            value,
            ...state.searches.filter((item) => item.toLowerCase() !== normalized),
          ];
          return { searches: next.slice(0, MAX_RECENT_SEARCHES) };
        });
      },
      clearSearches: () => set({ searches: [] }),
    }),
    {
      name: 'agyliza:recent-searches',
      storage: createJSONStorage(safeAsyncStorage),
      partialize: (state) => ({ searches: state.searches }),
    },
  ),
);
