import type { Timestamp } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/v2';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';

import { appLink, RESEND_API_KEY } from './config';
import { db } from './firebase';
import {
  decisionFullBody,
  declineReasonText,
  ROOM_REMOVED_REASON,
  requestFullBody,
  roomRemovedText,
  visitChangedFullBody,
} from './inbox-text';
import { type Lang, say } from './lang';
import { sendEmail } from './mail';
import { conflictingPeriod } from './periods';
import { sendPush } from './push';
import { hasBlocked, notificationRecipient } from './recipients';
import {
  declineForTakenDates,
  declineOverlappingPending,
  periodOf,
  roomReservedPeriods,
  syncReservedPeriods,
} from './reservations';
import {
  bookingDecision,
  firstName,
  formatVisit,
  newBookingRequest,
  roomRemoved,
  visitChanged,
} from './templates';

type BookingDoc = {
  status?: string;
  landlordId?: string;
  studentId?: string;
  room?: { title?: string };
  student?: { name?: string };
  moveInDate?: Timestamp;
  visitAt?: Timestamp;
  durationMonths?: number;
  message?: string;
  declineReason?: string;
  roomId?: string;
  reserved?: boolean;
};

/** O pedido conta para as datas reservadas do quarto? */
const holdsDates = (b: BookingDoc | undefined) => b?.status === 'accepted' && b.reserved === true;

/**
 * `bookings/{roomId}_{studentId}`:
 * - passa a `pending` (pedido novo ou repetido depois de recusado/cancelado)
 *   → push e email ao senhorio;
 * - `pending` → `accepted`/`declined` → push e email ao estudante.
 * - pedido novo que choca com datas reservadas → recusado logo, com o motivo;
 * - `reserved` muda (ou um pedido reservado é cancelado) → atualiza
 *   `rooms/{id}.reservedPeriods` e recusa os pendentes que chocam;
 * - aceite e `visitAt` muda → push e email ao estudante com a nova data;
 * - aceite → `cancelled` → push ao senhorio;
 * - quarto apagado (`ROOM_REMOVED_REASON`) → push e email ao estudante.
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
    const visitAt = after.visitAt?.toDate();

    try {
      const roomId = after.roomId ?? before?.roomId;
      if (roomId && holdsDates(before) !== holdsDates(after)) {
        const reserved = await syncReservedPeriods(roomId);
        if (holdsDates(after)) await declineOverlappingPending(roomId, reserved);
      }

      if (before?.status === 'accepted' && after.status === 'cancelled') {
        await sendPush(after.landlordId, 'bookings', (lang) => ({
          title: say(lang, 'Estudante desistiu', 'Student withdrew'),
          body: say(
            lang,
            `${after.student?.name?.trim() || 'O estudante'} desistiu de ${roomTitle}. Se já não o arrendou, volte a abrir o quarto.`,
            `${after.student?.name?.trim() || 'The student'} withdrew from ${roomTitle}. If it isn't rented, reopen the room.`,
          ),
          path: `/reserva/${bookingId}`,
          data: { type: 'booking_cancelled', bookingId },
        }));
        return;
      }

      if (
        before?.status === 'accepted' &&
        after.status === 'accepted' &&
        visitAt &&
        visitAt.getTime() !== before.visitAt?.toMillis()
      ) {
        await sendPush(after.studentId, 'bookings', (lang) => ({
          title: say(lang, 'Nova data da visita', 'New viewing date'),
          body: `${formatVisit(visitAt, lang)}: ${roomTitle}`,
          fullBody: visitChangedFullBody({ roomTitle, visitAt }, lang),
          path: `/reserva/${bookingId}`,
          data: { type: 'booking_decision', bookingId },
        }));
        const to = await notificationRecipient(after.studentId, 'bookings');
        if (!to) return;
        const landlord = await db.doc(`users/${after.landlordId}`).get();
        await sendEmail(
          to.email,
          visitChanged(
            {
              studentName: to.name,
              landlordName: firstName(landlord.get('name')),
              roomTitle,
              visitAt,
              link: appLink(`/reserva/${bookingId}`),
            },
            to.lang,
          ),
          { idempotencyKey, tag: 'booking-visit' },
        );
        return;
      }

      if (after.status === 'pending' && before?.status !== 'pending') {
        // Datas já reservadas: recusa logo (a app já avisa, isto é a garantia).
        const period = periodOf(after);
        if (roomId && period && conflictingPeriod(period, await roomReservedPeriods(roomId))) {
          await declineForTakenDates(bookingId);
          return;
        }
        if (await hasBlocked(after.landlordId, after.studentId)) return;
        const nameIn = (lang: Lang) =>
          after.student?.name?.trim() || say(lang, 'Um estudante', 'A student');
        await sendPush(after.landlordId, 'bookings', (lang) => ({
          title: say(lang, 'Nova proposta de reserva', 'New booking request'),
          body: say(
            lang,
            `${nameIn(lang)} enviou uma proposta para ${roomTitle}`,
            `${nameIn(lang)} sent a request for ${roomTitle}`,
          ),
          fullBody: requestFullBody(
            {
              studentName: nameIn(lang),
              roomTitle,
              moveInDate,
              durationMonths: after.durationMonths ?? 1,
              message: after.message,
            },
            lang,
          ),
          path: `/reserva/${bookingId}`,
          data: { type: 'booking_request', bookingId },
        }));
        const to = await notificationRecipient(after.landlordId, 'bookings');
        if (!to) return;
        await sendEmail(
          to.email,
          newBookingRequest(
            {
              landlordName: to.name,
              studentName: nameIn(to.lang),
              roomTitle,
              moveInDate,
              durationMonths: after.durationMonths ?? 1,
              message: after.message,
              link: appLink(`/reserva/${bookingId}`),
            },
            to.lang,
          ),
          { idempotencyKey, tag: 'booking-request' },
        );
        return;
      }

      if (
        (before?.status === 'pending' || before?.status === 'accepted') &&
        after.status === 'declined' &&
        after.declineReason === ROOM_REMOVED_REASON
      ) {
        const text = (lang: Lang) =>
          roomRemovedText(roomTitle, before.status === 'accepted' && !!visitAt, lang);
        await sendPush(after.studentId, 'bookings', (lang) => ({
          ...text(lang),
          path: `/reserva/${bookingId}`,
          data: { type: 'booking_decision', bookingId },
        }));
        const to = await notificationRecipient(after.studentId, 'bookings');
        if (!to) return;
        await sendEmail(
          to.email,
          roomRemoved(
            { studentName: to.name, ...text(to.lang), link: appLink(`/reserva/${bookingId}`) },
            to.lang,
          ),
          { idempotencyKey, tag: 'booking-room-removed' },
        );
        return;
      }

      if (
        before?.status === 'pending' &&
        (after.status === 'accepted' || after.status === 'declined')
      ) {
        const accepted = after.status === 'accepted';
        await sendPush(after.studentId, 'bookings', (lang) => ({
          title: accepted
            ? say(lang, 'Proposta aceite', 'Request accepted')
            : say(lang, 'Proposta recusada', 'Request declined'),
          body: accepted
            ? visitAt
              ? say(
                  lang,
                  `Visita marcada para ${formatVisit(visitAt, lang)}: ${roomTitle}`,
                  `Viewing booked for ${formatVisit(visitAt, lang)}: ${roomTitle}`,
                )
              : say(
                  lang,
                  `A tua proposta para ${roomTitle} foi aceite.`,
                  `Your request for ${roomTitle} was accepted.`,
                )
            : say(
                lang,
                `A tua proposta para ${roomTitle} não foi aceite.`,
                `Your request for ${roomTitle} wasn't accepted.`,
              ),
          fullBody: decisionFullBody(
            {
              accepted,
              roomTitle,
              moveInDate,
              declineReason: after.declineReason,
              visitAt,
            },
            lang,
          ),
          path: `/reserva/${bookingId}`,
          data: { type: 'booking_decision', bookingId },
        }));
        const to = await notificationRecipient(after.studentId, 'bookings');
        if (!to) return;
        const landlord = await db.doc(`users/${after.landlordId}`).get();
        await sendEmail(
          to.email,
          bookingDecision(
            {
              studentName: to.name,
              landlordName: firstName(landlord.get('name')),
              roomTitle,
              moveInDate,
              status: after.status,
              declineReason: declineReasonText(after.declineReason, to.lang),
              visitAt,
              link: appLink(`/reserva/${bookingId}`),
            },
            to.lang,
          ),
          { idempotencyKey, tag: `booking-${after.status}` },
        );
      }
    } catch (error) {
      // Sem repetir: o push e a app já mostram o pedido.
      logger.error('onBookingWritten', bookingId, error instanceof Error ? error.message : error);
    }
  },
);
