import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useEffect } from 'react';
import { useAuthUser } from '@/features/auth/hooks';
import { writeSystemMessage } from '@/features/conversations/api';
import { sendPush } from '@/features/notifications/send';
import type { Room } from '@/features/rooms/schemas';
import { useBlockedUserIds } from '@/features/safety/hooks';
import { useMyProfile } from '@/features/users/hooks';
import { db } from '@/lib/firebase';
import { cancelBooking, createBooking, decideBooking, markBookingSeen, toBooking } from './api';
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
  const { data: blockedIds } = useBlockedUserIds();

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
        },
        room,
        { moveInDate, durationMonths, phone, message },
      );
    },
    onSuccess: (booking) => {
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
      // Notifica o senhorio (nunca bloqueia; respeita preferências e bloqueios).
      if (booking && !blockedIds?.has(booking.landlordId)) {
        void sendPush(
          booking.landlordId,
          'Novo pedido',
          `Novo pedido para ${booking.room.title}`,
          { url: `/requests/${booking.id}` },
          'bookings',
        );
      }
    },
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
  const { data: blockedIds } = useBlockedUserIds();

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
          ? `✅ Pedido aceite para ${formatMoveIn(booking.moveInDate)} (${booking.durationMonths} meses)`
          : note
            ? `Pedido recusado: ${note}`
            : 'Pedido recusado';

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

      // Notifica o estudante da decisão (nunca bloqueia; respeita bloqueios).
      if (!blockedIds?.has(booking.studentId)) {
        void sendPush(
          booking.studentId,
          status === 'accepted' ? 'Pedido aceite' : 'Pedido recusado',
          `O seu pedido para ${booking.room.title} foi ${status === 'accepted' ? 'aceite' : 'recusado'}`,
          { url: '/my-bookings' },
          'bookings',
        );
      }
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
