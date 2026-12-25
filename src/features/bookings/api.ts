import {
  collection,
  doc,
  getDoc,
  getDocsFromServer,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { photoSource } from '@/features/rooms/format';
import type { Room } from '@/features/rooms/schemas';
import { t } from '@/i18n';
import { callFunction } from '@/lib/callable';
import { db } from '@/lib/firebase';
import { type Booking, bookingSchema } from './schemas';

export const bookingId = (roomId: string, studentId: string) => `${roomId}_${studentId}`;

const bookingsRef = () => collection(db, 'bookings');

export const toBooking = (id: string, data: unknown): Booking =>
  bookingSchema.parse({ id, ...(data as object) });

export type CreateBookingStudent = {
  name: string;
  photoURL: string | null;
  studentType: 'national' | 'international';
  country?: string;
  /** Cidade onde o estudante está (perfil), mostrada ao senhorio. */
  city?: string;
};

export type CreateBookingInput = {
  moveInDate: Date;
  durationMonths: number;
  message?: string;
};

export async function createBooking(
  studentId: string,
  student: CreateBookingStudent,
  room: Room,
  input: CreateBookingInput,
): Promise<Booking> {
  const id = bookingId(room.id, studentId);
  const ref = doc(db, 'bookings', id);

  // Id fixo = um pedido ativo por quarto e estudante. Se já existir um pedido
  // pendente/aceite, bloqueia; se estiver recusado/cancelado, deixa recriar.
  const existing = await getDoc(ref);
  if (existing.exists()) {
    const status = existing.data().status;
    if (status === 'pending' || status === 'accepted') {
      throw new Error(t('Já enviou uma proposta para este quarto'));
    }
  }

  await setDoc(ref, {
    roomId: room.id,
    room: {
      title: room.title,
      area: room.area,
      pricePerMonth: room.pricePerMonth,
      photo: photoSource(room.photos[0], 'thumb') ?? '',
    },
    landlordId: room.ownerId,
    studentId,
    student: {
      name: student.name,
      photoURL: student.photoURL ?? null,
      studentType: student.studentType,
      ...(student.country ? { country: student.country } : {}),
      ...(student.city ? { city: student.city } : {}),
    },
    moveInDate: Timestamp.fromDate(input.moveInDate),
    durationMonths: input.durationMonths,
    // Já não se pede: combina-se no chat. As versões antigas da app exigem o campo.
    phone: '',
    ...(input.message ? { message: input.message } : {}),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    seenByLandlord: false,
    seenByStudent: true,
  });

  const snap = await getDoc(ref);
  return toBooking(snap.id, snap.data());
}

/** Leitura única dos pedidos do estudante (o onSnapshot vive no hook). */
export async function fetchMyBookings(studentId: string): Promise<Booking[]> {
  const q = query(bookingsRef(), where('studentId', '==', studentId), orderBy('createdAt', 'desc'));
  const snap = await getDocsFromServer(q);
  return snap.docs.map((d) => toBooking(d.id, d.data()));
}

/** Leitura única dos pedidos recebidos pelo senhorio (o onSnapshot vive no hook). */
export async function fetchReceivedRequests(landlordId: string): Promise<Booking[]> {
  const q = query(
    bookingsRef(),
    where('landlordId', '==', landlordId),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocsFromServer(q);
  return snap.docs.map((d) => toBooking(d.id, d.data()));
}

export async function fetchBooking(id: string): Promise<Booking | null> {
  const snap = await getDoc(doc(db, 'bookings', id));
  if (!snap.exists()) return null;
  return toBooking(snap.id, snap.data());
}

/** Estudante cancela um pedido pendente ou aceite (depois pode pedir outra data). */
export async function cancelBooking(bookingId: string): Promise<void> {
  await updateDoc(doc(db, 'bookings', bookingId), {
    status: 'cancelled',
    updatedAt: serverTimestamp(),
  });
}

/** Senhorio recusa uma proposta pendente. */
export async function declineBooking(bookingId: string, declineReason?: string): Promise<void> {
  await updateDoc(doc(db, 'bookings', bookingId), {
    status: 'declined',
    updatedAt: serverTimestamp(),
    seenByLandlord: true,
    seenByStudent: false,
    ...(declineReason ? { declineReason } : {}),
  });
}

/**
 * Senhorio aceita uma proposta pendente, ou muda a visita de uma já aceite. É no
 * servidor porque só ele vê todas as visitas do estudante e do senhorio.
 */
export async function scheduleVisit(bookingId: string, visitAt: Date): Promise<void> {
  await callFunction('scheduleVisit', { bookingId, visitAt: visitAt.getTime() });
}

/**
 * Senhorio reserva (ou liberta) as datas de um pedido aceite. A Cloud Function
 * `onBookingWritten` atualiza `rooms/{id}.reservedPeriods` e recusa os pedidos
 * pendentes que chocam com estas datas.
 */
export async function setBookingReserved(bookingId: string, reserved: boolean): Promise<void> {
  await updateDoc(doc(db, 'bookings', bookingId), { reserved, updatedAt: serverTimestamp() });
}

/** Marca o pedido como visto pelo senhorio ou pelo estudante. */
export async function markBookingSeen(
  bookingId: string,
  viewer: 'landlord' | 'student',
): Promise<void> {
  await updateDoc(doc(db, 'bookings', bookingId), {
    [viewer === 'landlord' ? 'seenByLandlord' : 'seenByStudent']: true,
  });
}
