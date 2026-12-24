import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';
import { isValidPhone } from '@/features/phone/phone';
import { t } from '@/i18n';

const startOfToday = () => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
};

/** Estadias de 6 a 12 meses (`firestore.rules` impõe o mesmo). */
export const DURATION_OPTIONS = [6, 7, 8, 9, 10, 11, 12] as const;
export type DurationMonths = (typeof DURATION_OPTIONS)[number];

/** Formulário "Proposta de reserva" (o que o estudante preenche). */
export const bookingRequestSchema = z.object({
  roomId: z.string().min(1, t('Quarto inválido')),
  moveInDate: z.date().refine((d) => d.getTime() >= startOfToday().getTime(), {
    message: t('A data de entrada não pode ser no passado'),
  }),
  durationMonths: z.number().refine((v) => (DURATION_OPTIONS as readonly number[]).includes(v), {
    message: t('Selecione uma duração válida'),
  }),
  fullName: z.string().min(2, t('O nome deve ter pelo menos 2 caracteres')),
  phone: z
    .string()
    .min(1, t('Indique o seu telemóvel'))
    .refine(isValidPhone, { message: t('Número inválido para o país escolhido') }),
  message: z.string().max(500, t('A mensagem não pode ter mais de 500 caracteres')).optional(),
});
export type BookingRequest = z.infer<typeof bookingRequestSchema>;

export const bookingStatusSchema = z.enum(['pending', 'accepted', 'declined', 'cancelled']);
export type BookingStatus = z.infer<typeof bookingStatusSchema>;

// `catch` tolera o instante em que `serverTimestamp()` ainda não foi resolvido
// pelo servidor (o onSnapshot vê o campo como null momentaneamente).
const tsDate = z
  .instanceof(Timestamp)
  .transform((t) => t.toDate())
  .catch(() => new Date());

/**
 * Proposta de reserva (com o perfil do estudante), em `bookings/{roomId}_{studentId}` (id fixo = um
 * envio ativo por quarto e estudante). `room` e `student` são instantâneos
 * desnormalizados: as regras de segurança não permitem ler o perfil do
 * estudante nem quartos não disponíveis através de outra coleção.
 */
export const bookingSchema = z.object({
  id: z.string(),
  roomId: z.string(),
  room: z.object({
    title: z.string(),
    area: z.string(),
    pricePerMonth: z.number(),
    photo: z.string().catch(''),
  }),
  landlordId: z.string(),
  studentId: z.string(),
  student: z.object({
    name: z.string(),
    photoURL: z.string().nullable().catch(null),
    studentType: z.enum(['national', 'international']),
    country: z.string().optional(),
    city: z.string().optional(),
  }),
  moveInDate: tsDate,
  durationMonths: z.number(),
  phone: z.string(),
  message: z.string().optional(),
  status: bookingStatusSchema,
  createdAt: tsDate,
  updatedAt: tsDate,
  seenByLandlord: z.boolean().catch(false),
  seenByStudent: z.boolean().catch(true),
  declineReason: z.string().optional(),
  /** Visita marcada pelo senhorio ao aceitar (as propostas antigas não têm). */
  visitAt: z
    .instanceof(Timestamp)
    .transform((t) => t.toDate())
    .optional()
    .catch(undefined),
  /** O senhorio reservou estas datas (pedido aceite). Bloqueia-as para outros pedidos. */
  reserved: z.boolean().catch(false),
});
export type Booking = z.infer<typeof bookingSchema>;
