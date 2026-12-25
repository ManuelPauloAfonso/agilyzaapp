import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeAsyncStorage } from '@/lib/safe-storage';

/** Aumentar quando se passa a medir mais do que a pessoa aceitou: volta a perguntar. */
const CONSENT_VERSION = 1;

type Consent = { granted: boolean; version: number; at: string };

type ConsentStore = {
  consent: Consent | null;
  hydrated: boolean;
  decide: (granted: boolean) => void;
};

/** Escolha sobre a medição, por telemóvel (também para quem não tem conta). */
export const useConsentStore = create<ConsentStore>()(
  persist(
    (set) => ({
      consent: null,
      hydrated: false,
      decide: (granted) =>
        set({ consent: { granted, version: CONSENT_VERSION, at: new Date().toISOString() } }),
    }),
    {
      name: 'agyliza-analytics-consent',
      storage: createJSONStorage(safeAsyncStorage),
      partialize: ({ consent }) => ({ consent }),
      onRehydrateStorage: () => () => useConsentStore.setState({ hydrated: true }),
    },
  ),
);

/** `null`: ainda não respondeu (ou respondeu a uma versão antiga). */
export const choiceOf = ({ consent }: ConsentStore): boolean | null =>
  consent?.version === CONSENT_VERSION ? consent.granted : null;
