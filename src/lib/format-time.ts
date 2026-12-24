/** Hora (hoje), "Ontem" ou a data, como na lista de conversas. */
import { locale, t } from '@/i18n';

export function formatTimestamp(date: Date, now: Date = new Date()): string {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((today.getTime() - day.getTime()) / 86_400_000);
  if (diffDays === 0) {
    return date.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  }
  if (diffDays === 1) return t('Ontem');
  return date.toLocaleDateString(locale());
}
