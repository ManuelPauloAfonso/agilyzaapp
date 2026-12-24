import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';
import { t } from '@/i18n';

export const reportReasonSchema = z.enum([
  'fake_listing',
  'fraud_payment',
  'inappropriate',
  'harassment',
  'other',
]);
export type ReportReason = z.infer<typeof reportReasonSchema>;

export const reportTypeSchema = z.enum(['room', 'user']);
export type ReportType = z.infer<typeof reportTypeSchema>;

/** Motivos de denúncia apresentados na UI (a ordem é a mostrada). */
export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'fake_listing', label: t('Anúncio falso') },
  { value: 'fraud_payment', label: t('Fraude ou pedido de pagamento suspeito') },
  { value: 'inappropriate', label: t('Conteúdo impróprio') },
  { value: 'harassment', label: t('Assédio') },
  { value: 'other', label: t('Outro') },
];

export type ReportInput = {
  type: ReportType;
  targetId: string;
  reason: ReportReason;
  details?: string;
};

const date = z
  .instanceof(Timestamp)
  .transform((t) => t.toDate())
  .catch(() => new Date());

/** Utilizador bloqueado, tal como é lido de users/{uid}/blocked/{otherUid}. */
export const blockedUserSchema = z.object({
  blockedUid: z.string(),
  name: z.string(),
  photoURL: z.string().url().nullable().catch(null),
  createdAt: date,
});
export type BlockedUser = z.infer<typeof blockedUserSchema>;
