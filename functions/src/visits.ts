import { Timestamp } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

import { fail, limit, readId, requireUser } from './callable';
import { db } from './firebase';

const MINUTE_MS = 60_000;
const YEAR_MS = 366 * 24 * 60 * MINUTE_MS;
/** `{roomId}_{studentId}`: pode passar dos 128 caracteres de um id simples. */
const BOOKING_ID = /^[A-Za-z0-9_-]{1,260}$/;

/** Dia e hora da visita, ao minuto. */
function readVisit(data: unknown): Timestamp {
  const value = (data as { visitAt?: unknown } | null)?.visitAt;
  const now = Date.now();
  if (typeof value !== 'number' || !Number.isFinite(value) || value > now + YEAR_MS) {
    throw new HttpsError('invalid-argument', 'Pedido inválido.');
  }
  const minute = Math.floor(value / MINUTE_MS) * MINUTE_MS;
  if (minute <= now) throw fail('failed-precondition', 'Escolha uma data e hora no futuro.');
  return Timestamp.fromMillis(minute);
}

/**
 * Senhorio: aceita uma proposta com a data da visita, ou muda a data de uma já
 * aceite. Nem o senhorio (em nenhum dos seus quartos) nem o estudante podem ter
 * outra visita ao mesmo dia e hora. A transação garante-o mesmo com dois
 * pedidos ao mesmo tempo; as notificações saem de `onBookingWritten`.
 */
export const scheduleVisit = onCall(async (request) => {
  const uid = requireUser(request);
  const bookingId = readId(request.data, 'bookingId', BOOKING_ID);
  const visitAt = readVisit(request.data);
  await limit(`visit:${uid}`, 120);

  const bookings = db.collection('bookings');
  const ref = bookings.doc(bookingId);
  await db.runTransaction(async (tx) => {
    const booking = await tx.get(ref);
    if (!booking.exists || booking.get('landlordId') !== uid) {
      throw fail('not-found', 'Esta proposta já não existe.');
    }
    if (!['pending', 'accepted'].includes(booking.get('status'))) {
      throw fail('failed-precondition', 'Esta proposta já não está ativa.');
    }

    // Só igualdades: não precisa de índice composto.
    const sameTime = (field: 'landlordId' | 'studentId', id: string) =>
      tx.get(bookings.where(field, '==', id).where('visitAt', '==', visitAt));
    const [mine, theirs] = await Promise.all([
      sameTime('landlordId', uid),
      sameTime('studentId', booking.get('studentId')),
    ]);
    const other = (d: { id: string; get: (field: string) => unknown }) =>
      d.id !== bookingId && d.get('status') === 'accepted';
    if (mine.docs.some(other)) {
      throw fail('failed-precondition', 'Já tem outra visita marcada para esse dia e hora.');
    }
    if (theirs.docs.some(other)) {
      throw fail(
        'failed-precondition',
        'O estudante já tem outra visita nesse dia e hora. Escolha outra hora.',
      );
    }

    tx.update(ref, {
      status: 'accepted',
      visitAt,
      updatedAt: Timestamp.now(),
      seenByLandlord: true,
      seenByStudent: false,
    });
  });
  return { ok: true };
});
