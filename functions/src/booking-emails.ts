import type { Timestamp } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/v2';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';

import { appLink, RESEND_API_KEY } from './config';
import { db } from './firebase';
import { sendEmail } from './mail';
import { sendPush } from './push';
import { hasBlocked, notificationRecipient } from './recipients';
import { bookingDecision, firstName, newBookingRequest } from './templates';

type BookingDoc = {
  status?: string;
  landlordId?: string;
  studentId?: string;
  room?: { title?: string };
  student?: { name?: string };
  moveInDate?: Timestamp;
  durationMonths?: number;
  message?: string;
  declineReason?: string;
};

/**
 * `bookings/{roomId}_{studentId}`:
 * - passa a `pending` (pedido novo ou repetido depois de recusado/cancelado)
 *   → push e email ao senhorio;
 * - `pending` → `accepted`/`declined` → push e email ao estudante.
 * Respeita `notificationPrefs.bookings` e os bloqueios. Os links levam a
 * `/app/reserva/<id>`, que a app abre no pedido (senhorio) ou nas reservas
 * (estudante).
 */
export const onBookingWritten = onDocumentWritten(
  { document: 'bookings/{bookingId}', secrets: [RESEND_API_KEY] },
  async (event) => {
    const before = event.data?.before.data() as BookingDoc | undefined;
    const after = event.data?.after.data() as BookingDoc | undefined;
    if (!after?.landlordId || !after.studentId) return;

    const { bookingId } = event.params;
    const idempotencyKey = `booking/${event.id}`;
    const roomTitle = after.room?.title ?? 'o teu quarto';
    const moveInDate = after.moveInDate?.toDate() ?? new Date();

    try {
      if (after.status === 'pending' && before?.status !== 'pending') {
        if (await hasBlocked(after.landlordId, after.studentId)) return;
        const studentName = after.student?.name?.trim() || 'Um estudante';
        await sendPush(after.landlordId, 'bookings', {
          title: 'Novo pedido de reserva',
          body: `${studentName} quer reservar ${roomTitle}`,
          path: `/reserva/${bookingId}`,
          data: { type: 'booking_request', bookingId },
        });
        const to = await notificationRecipient(after.landlordId, 'bookings');
        if (!to) return;
        await sendEmail(
          to.email,
          newBookingRequest({
            landlordName: to.name,
            studentName,
            roomTitle,
            moveInDate,
            durationMonths: after.durationMonths ?? 1,
            message: after.message,
            link: appLink(`/reserva/${bookingId}`),
          }),
          { idempotencyKey, tag: 'booking-request' },
        );
        return;
      }

      if (
        before?.status === 'pending' &&
        (after.status === 'accepted' || after.status === 'declined')
      ) {
        const accepted = after.status === 'accepted';
        await sendPush(after.studentId, 'bookings', {
          title: accepted ? 'Pedido aceite' : 'Pedido recusado',
          body: accepted
            ? `O teu pedido para ${roomTitle} foi aceite.`
            : `O teu pedido para ${roomTitle} não foi aceite.`,
          path: `/reserva/${bookingId}`,
          data: { type: 'booking_decision', bookingId },
        });
        const to = await notificationRecipient(after.studentId, 'bookings');
        if (!to) return;
        const landlord = await db.doc(`users/${after.landlordId}`).get();
        await sendEmail(
          to.email,
          bookingDecision({
            studentName: to.name,
            landlordName: firstName(landlord.get('name')),
            roomTitle,
            moveInDate,
            status: after.status,
            declineReason: after.declineReason,
            link: appLink(`/reserva/${bookingId}`),
          }),
          { idempotencyKey, tag: `booking-${after.status}` },
        );
      }
    } catch (error) {
      // Sem repetir: o push e a app já mostram o pedido.
      logger.error('onBookingWritten', bookingId, error instanceof Error ? error.message : error);
    }
  },
);
