import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeAsyncStorage } from '@/lib/safe-storage';
import type { PublishDraftValues } from './schemas';

export type PublishDraft = {
  /** 'new' para um quarto novo, ou o id do quarto em edição. */
  key: string;
  ownerId: string;
  step: number;
  values: PublishDraftValues;
  savedAt: number;
};

type DraftStore = {
  drafts: Record<string, PublishDraft>;
  hydrated: boolean;
  setHydrated: () => void;
  saveDraft: (draft: PublishDraft) => void;
  clearDraft: (key: string) => void;
};

/** Rascunho do "Publicar quarto" guardado localmente (AsyncStorage). */
export const usePublishDraftStore = create<DraftStore>()(
  persist(
    (set) => ({
      drafts: {},
      hydrated: false,
      setHydrated: () => set({ hydrated: true }),
      saveDraft: (draft) => set((state) => ({ drafts: { ...state.drafts, [draft.key]: draft } })),
      clearDraft: (key) =>
        set((state) => {
          const { [key]: _removed, ...rest } = state.drafts;
          return { drafts: rest };
        }),
    }),
    {
      name: 'agyliza-publish-drafts',
      storage: createJSONStorage(safeAsyncStorage),
      partialize: (state) => ({ drafts: state.drafts }),
      onRehydrateStorage: () => (state, error) => {
        if (state) {
          state.setHydrated();
        } else if (error) {
          // Storage indisponível: não bloquear o formulário.
          usePublishDraftStore.setState({ hydrated: true });
        }
      },
    },
  ),
);
