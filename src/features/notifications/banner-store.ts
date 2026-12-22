import { create } from 'zustand';

export type BannerNotification = { id: string; title: string; body?: string; url?: string };

type BannerState = {
  current: BannerNotification | null;
  show: (notification: BannerNotification) => void;
  hide: () => void;
};

/** Notificação recebida com a app aberta (mostrada pelo `NotificationBanner`). */
export const useNotificationBannerStore = create<BannerState>((set) => ({
  current: null,
  show: (current) => set({ current }),
  hide: () => set({ current: null }),
}));
