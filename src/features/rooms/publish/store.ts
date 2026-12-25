import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { FoundStudent } from '@/features/roommates/api';
import type { Answers } from '@/features/roommates/questions';
import { safeAsyncStorage } from '@/lib/safe-storage';
import type { Resident } from '../residents';
import type { PublishDraftValues } from './schemas';

export type PublishDraft = {
  /** 'new' para um quarto novo, ou o id do quarto em edição. */
  key: string;
  ownerId: string;
  step: number;
  values: PublishDraftValues;
  savedAt: number;
};

/** Quem vive na casa de um quarto ainda por publicar. */
export type DraftHouse = {
  ownerId: string;
  manual: { resident: Resident; answers: Answers }[];
  /** Estudantes com conta: recebem o pedido quando o quarto for publicado. */
  students: FoundStudent[];
};

type DraftStore = {
  drafts: Record<string, PublishDraft>;
  house: DraftHouse | null;
  setHouse: (house: DraftHouse) => void;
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
      house: null,
      setHouse: (house) => set({ house }),
      hydrated: false,
      setHydrated: () => set({ hydrated: true }),
      saveDraft: (draft) => set((state) => ({ drafts: { ...state.drafts, [draft.key]: draft } })),
      clearDraft: (key) =>
        set((state) => {
          const { [key]: _removed, ...rest } = state.drafts;
          return { drafts: rest, ...(key === 'new' ? { house: null } : {}) };
        }),
    }),
    {
      name: 'agyliza-publish-drafts',
      storage: createJSONStorage(safeAsyncStorage),
      partialize: ({ drafts, house }) => ({ drafts, house }),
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
