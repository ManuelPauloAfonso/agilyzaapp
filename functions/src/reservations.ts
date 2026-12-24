import { type DocumentData, type Timestamp, Timestamp as TS } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/v2';

import { db } from './firebase';
import { DATES_TAKEN_REASON, ROOM_REMOVED_REASON } from './inbox-text';
import { bookingPeriod, conflictingPeriod, type Period } from './periods';

/**
 * Datas reservadas de um quarto: os pedidos aceites que o senhorio marcou como
 * reservados (`bookings.reserved`). Guardadas em `rooms/{id}.reservedPeriods`
 * (só datas, sem dados dos estudantes) para quem pede o quarto as poder ver.
 */

type BookingDates = { moveInDate?: Timestamp; durationMonths?: number };

export function periodOf(data: BookingDates | DocumentData | undefined): Period | null {
  const moveIn = data?.moveInDate as Timestamp | undefined;
  const months = data?.durationMonths as number | undefined;
  if (!moveIn || typeof months !== 'number') return null;
  return bookingPeriod(moveIn.toDate(), months);
}

/** Reconstrói `rooms/{roomId}.reservedPeriods`. Devolve os períodos. */
export async function syncReservedPeriods(roomId: string): Promise<Period[]> {
  const snap = await db
    .collection('bookings')
    .where('roomId', '==', roomId)
    .where('status', '==', 'accepted')
    .where('reserved', '==', true)
    .get();
  const periods = snap.docs
    .map((d) => periodOf(d.data()))
    .filter((p): p is Period => p !== null)
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const room = db.doc(`rooms/${roomId}`);
  if ((await room.get()).exists) {
    await room.update({
      reservedPeriods: periods.map((p) => ({
        start: TS.fromDate(p.start),
        end: TS.fromDate(p.end),
      })),
    });
  }
  return periods;
}

/** Períodos reservados guardados no quarto. */
export async function roomReservedPeriods(roomId: string): Promise<Period[]> {
  const raw = (await db.doc(`rooms/${roomId}`).get()).get('reservedPeriods') as
    | { start?: Timestamp; end?: Timestamp }[]
    | undefined;
  return (raw ?? []).flatMap((p) =>
    p.start && p.end ? [{ start: p.start.toDate(), end: p.end.toDate() }] : [],
  );
}

/** Recusa um pedido pendente porque as datas já estão reservadas. */
export async function declineForTakenDates(bookingId: string): Promise<void> {
  await db.doc(`bookings/${bookingId}`).update({
    status: 'declined',
    declineReason: DATES_TAKEN_REASON,
    seenByStudent: false,
    updatedAt: TS.now(),
  });
}

/**
 * Quarto apagado: recusa as propostas ativas. Num quarto já arrendado as aceites
 * ficam como estão (são de quem lá vive; apagou-se só o anúncio).
 */
export async function declineForRemovedRoom(roomId: string, rented: boolean): Promise<void> {
  const active = await db
    .collection('bookings')
    .where('roomId', '==', roomId)
    .where('status', 'in', rented ? ['pending'] : ['pending', 'accepted'])
    .get();
  await Promise.all(
    active.docs.map((d) =>
      d.ref.update({
        status: 'declined',
        declineReason: ROOM_REMOVED_REASON,
        seenByLandlord: true,
        seenByStudent: false,
        updatedAt: TS.now(),
      }),
    ),
  );
}

/** Recusa os pedidos pendentes do quarto que chocam com as datas reservadas. */
export async function declineOverlappingPending(roomId: string, reserved: Period[]): Promise<void> {
  if (reserved.length === 0) return;
  const pending = await db
    .collection('bookings')
    .where('roomId', '==', roomId)
    .where('status', '==', 'pending')
    .get();
  await Promise.all(
    pending.docs.map(async (d) => {
      const period = periodOf(d.data());
      if (period && conflictingPeriod(period, reserved)) {
        await declineForTakenDates(d.id);
        logger.info('declineOverlappingPending', d.id);
      }
    }),
  );
}
