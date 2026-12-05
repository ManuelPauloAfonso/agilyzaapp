import { z } from 'zod';

/**
 * Preferências de notificação por utilizador, guardadas em
 * `users/{uid}.notificationPrefs`. Por omissão estão ambas ligadas.
 */
export const notificationPrefsSchema = z.object({
  messages: z.boolean().catch(true),
  bookings: z.boolean().catch(true),
});

export type NotificationPrefs = z.infer<typeof notificationPrefsSchema>;

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  messages: true,
  bookings: true,
};
