import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useEffect } from 'react';
import { useAuthUser } from '@/features/auth/hooks';
import { writeSystemMessage } from '@/features/conversations/api';
import { roomKeys } from '@/features/rooms/queries';
import type { Room } from '@/features/rooms/schemas';
import { fetchUserProfile } from '@/features/users/api';
import { useMyProfile } from '@/features/users/hooks';
import { db } from '@/lib/firebase';
import {
  cancelBooking,
  createBooking,
  decideBooking,
  markBookingSeen,
  setBookingReserved,
  toBooking,
} from './api';
import { bookingKeys, bookingQueries } from './queries';
import type { Booking } from './schemas';

function formatMoveIn(date: Date): string {
  return date.toLocaleDateString('pt-PT');
}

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
    mutationFn: ({
      room,
      moveInDate,
      durationMonths,
      fullName,
      phone,
      message,
    }: {
      room: Room;
      moveInDate: Date;
      durationMonths: number;
      fullName: string;
      phone: string;
      message?: string;
    }) => {
      if (!user) throw new Error('Sessão necessária');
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
        { moveInDate, durationMonths, phone, message },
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
    mutationFn: (bookingId: string) => cancelBooking(bookingId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
  });
}

/** Senhorio aceita/recusa um pedido e escreve a mensagem de sistema na conversa. */
export function useDecideBooking() {
  const queryClient = useQueryClient();
  const { data: profile } = useMyProfile();

  return useMutation({
    mutationFn: async ({
      booking,
      status,
      note,
    }: {
      booking: Booking;
      status: 'accepted' | 'declined';
      note?: string;
    }) => {
      await decideBooking(booking.id, status, note);

      const text =
        status === 'accepted'
          ? `✅ Perfil aceite: entrada a ${formatMoveIn(booking.moveInDate)} (${booking.durationMonths} meses)`
          : note
            ? `Perfil recusado: ${note}`
            : 'Perfil recusado';

      await writeSystemMessage(
        {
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
        },
        text,
      );

      // A push ao estudante é enviada pela Cloud Function `onBookingWritten`.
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
  const { data: bookings, isPending } = useMyBookings();
  const booking = roomId
    ? bookings?.find((b) => b.roomId === roomId && isActiveBooking(b))
    : undefined;
  return { booking, isPending };
}

/** Senhorio reserva ou liberta as datas de um pedido aceite. */
export function useSetBookingReserved() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bookingId, reserved }: { bookingId: string; reserved: boolean }) =>
      setBookingReserved(bookingId, reserved),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
      queryClient.invalidateQueries({ queryKey: roomKeys.all });
    },
  });
}

/** Perfil atual do estudante, para o senhorio (universidade, curso, sobre mim). */
export function useStudentProfile(studentId: string | undefined) {
  return useQuery({
    queryKey: ['users', 'profile', studentId],
    queryFn: () => fetchUserProfile(studentId ?? ''),
    enabled: !!studentId,
    staleTime: 10 * 60_000,
  });
}

/**
 * Onde o estudante está ("Lisboa, Portugal"), para o senhorio. Usa o
 * instantâneo do pedido; pedidos antigos (sem cidade) leem o perfil.
 */
export function useStudentLocation(booking: Booking): string {
  const { student, studentId } = booking;
  const { data: profile } = useStudentProfile(student.city ? undefined : studentId);
  const city = student.city ?? profile?.city?.trim();
  const country =
    student.country ?? (profile?.accountType === 'student' ? profile.country : undefined);
  return [city, country].filter((part): part is string => !!part).join(', ');
}
