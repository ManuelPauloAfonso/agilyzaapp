import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useEffect } from 'react';
import { yesNo } from '@/features/analytics/events';
import { tracked } from '@/features/analytics/track';
import { useAuthUser } from '@/features/auth/hooks';
import { type ConversationSeed, writeSystemMessage } from '@/features/conversations/api';
import { locationLabel } from '@/features/location/country';
import { roomKeys } from '@/features/rooms/queries';
import type { Room } from '@/features/rooms/schemas';
import { useMyProfile, useUserProfile } from '@/features/users/hooks';
import { t } from '@/i18n';
import { db } from '@/lib/firebase';
import { isUnknownEmpty } from '@/lib/firestore-read';
import {
  cancelBooking,
  createBooking,
  declineBooking,
  markBookingSeen,
  scheduleVisit,
  setBookingReserved,
  toBooking,
} from './api';
import { bookingKeys, bookingQueries } from './queries';
import type { Booking } from './schemas';
import { formatVisit } from './visit';

/** Pedidos do estudante, em tempo real (studentId == uid, mais recente primeiro). */
export function useMyBookings() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const uid = user?.uid;
  const options = bookingQueries.mine(uid ?? '');

  useEffect(() => {
    if (!uid) return;
    const q = query(
      collection(db, 'bookings'),
      where('studentId', '==', uid),
      orderBy('createdAt', 'desc'),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (isUnknownEmpty(snap)) return;
        queryClient.setQueryData(
          options.queryKey,
          snap.docs.map((d) => toBooking(d.id, d.data())),
        );
      },
      // O erro chega ao ecrã pelo queryFn (estado "Tentar de novo").
      (error) => {
        if (__DEV__) console.warn('[bookings] onSnapshot', error);
      },
    );
    return unsub;
  }, [uid, options.queryKey, queryClient]);

  return useQuery({ ...options, enabled: !!uid });
}

/** Pedidos recebidos pelo senhorio, em tempo real (landlordId == uid). */
export function useReceivedRequests() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const uid = user?.uid;
  const options = bookingQueries.requests(uid ?? '');

  useEffect(() => {
    if (!uid) return;
    const q = query(
      collection(db, 'bookings'),
      where('landlordId', '==', uid),
      orderBy('createdAt', 'desc'),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (isUnknownEmpty(snap)) return;
        queryClient.setQueryData(
          options.queryKey,
          snap.docs.map((d) => toBooking(d.id, d.data())),
        );
      },
      // O erro chega ao ecrã pelo queryFn (estado "Tentar de novo").
      (error) => {
        if (__DEV__) console.warn('[bookings] onSnapshot', error);
      },
    );
    return unsub;
  }, [uid, options.queryKey, queryClient]);

  return useQuery({ ...options, enabled: !!uid });
}

export function useBooking(id: string | undefined) {
  return useQuery({
    ...bookingQueries.detail(id ?? ''),
    enabled: !!id,
  });
}

/** Estudante cria um pedido de reserva (setDoc no id fixo). */
export function useCreateBooking() {
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();

  return useMutation({
    meta: tracked<{ durationMonths: number }>('booking_requested', (v) => ({
      months: v.durationMonths,
    })),
    mutationFn: ({
      room,
      moveInDate,
      durationMonths,
      fullName,
      message,
    }: {
      room: Room;
      moveInDate: Date;
      durationMonths: number;
      fullName: string;
      message?: string;
    }) => {
      if (!user) throw new Error(t('Sessão necessária'));
      const studentProfile = profile?.accountType === 'student' ? profile : undefined;
      return createBooking(
        user.uid,
        {
          name: fullName,
          photoURL: profile?.photoURL ?? null,
          studentType: studentProfile?.studentType ?? 'national',
          country: studentProfile?.country,
          city: profile?.city?.trim() || undefined,
        },
        room,
        { moveInDate, durationMonths, message },
      );
    },
    // A push ao senhorio é enviada pela Cloud Function `onBookingWritten`.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
  });
}

/** Estudante cancela um pedido pendente. */
export function useCancelBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: tracked('booking_cancelled'),
    mutationFn: (bookingId: string) => cancelBooking(bookingId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
  });
}

/** Conversa da proposta, com os nomes e fotos atuais (para as mensagens de sistema). */
function useBookingSeed() {
  const { data: profile } = useMyProfile();
  return (booking: Booking): ConversationSeed => ({
    roomId: booking.roomId,
    room: booking.room,
    owner: {
      uid: booking.landlordId,
      name: profile?.name ?? 'Senhorio',
      photoURL: profile?.photoURL ?? null,
    },
    tenant: {
      uid: booking.studentId,
      name: booking.student.name,
      photoURL: booking.student.photoURL ?? null,
    },
  });
}

/** Senhorio recusa uma proposta e escreve a mensagem de sistema na conversa. */
export function useDeclineBooking() {
  const queryClient = useQueryClient();
  const seed = useBookingSeed();
  return useMutation({
    meta: tracked('booking_declined'),
    mutationFn: async ({ booking, note }: { booking: Booking; note?: string }) => {
      await declineBooking(booking.id, note);
      await writeSystemMessage(
        seed(booking),
        note ? `Proposta recusada: ${note}` : 'Proposta recusada',
      );
      // A push ao estudante é enviada pela Cloud Function `onBookingWritten`.
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
  });
}

/** Senhorio aceita a proposta com a data da visita, ou muda a data de uma já aceite. */
export function useScheduleVisit() {
  const queryClient = useQueryClient();
  const seed = useBookingSeed();
  return useMutation({
    meta: tracked<{ booking: Booking }>('visit_scheduled', (v) => ({
      first: yesNo(v.booking.status === 'pending'),
    })),
    mutationFn: async ({ booking, visitAt }: { booking: Booking; visitAt: Date }) => {
      await scheduleVisit(booking.id, visitAt);
      // Guardada em português; `systemMessageText` traduz ao mostrar.
      const visit = formatVisit(visitAt, 'pt');
      await writeSystemMessage(
        seed(booking),
        booking.status === 'pending'
          ? `✅ Proposta aceite. Visita marcada para ${visit}.`
          : `📅 Nova data da visita: ${visit}.`,
      );
      // A push e o email ao estudante são enviados pela Cloud Function `onBookingWritten`.
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
  });
}

/** Marca o pedido como visto (limpa o indicador de "novo"). */
export function useMarkBookingSeen() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bookingId, viewer }: { bookingId: string; viewer: 'landlord' | 'student' }) =>
      markBookingSeen(bookingId, viewer),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
  });
}

/** Pedidos que ainda contam (um por quarto): o estudante só pode cancelar. */
export const isActiveBooking = (booking: Booking) =>
  booking.status === 'pending' || booking.status === 'accepted';

/** O pedido ativo do estudante para este quarto, se houver. */
export function useMyActiveBooking(roomId: string | undefined) {
  const { data: bookings, isPending, errorUpdateCount } = useMyBookings();
  const booking = roomId
    ? bookings?.find((b) => b.roomId === roomId && isActiveBooking(b))
    : undefined;
  // Depois de falhar já não bloqueia o ecrã, mesmo enquanto volta a tentar.
  return { booking, isPending: isPending && errorUpdateCount === 0 };
}

/** Senhorio reserva ou liberta as datas de um pedido aceite. */
export function useSetBookingReserved() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: tracked<{ reserved: boolean }>('room_reserved', (v) => ({ reserved: yesNo(v.reserved) })),
    mutationFn: ({ bookingId, reserved }: { bookingId: string; reserved: boolean }) =>
      setBookingReserved(bookingId, reserved),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
      queryClient.invalidateQueries({ queryKey: roomKeys.all });
    },
  });
}

/**
 * Onde o estudante está ("Lisboa, Portugal"), para o senhorio. Usa o
 * instantâneo do pedido; pedidos antigos (sem cidade) leem o perfil.
 */
export function useStudentLocation(booking: Booking): string {
  const { student, studentId } = booking;
  const { data: profile } = useUserProfile(student.city ? undefined : studentId);
  const city = student.city ?? profile?.city?.trim();
  const country =
    student.country ?? (profile?.accountType === 'student' ? profile.country : undefined);
  return locationLabel(city, country);
}
