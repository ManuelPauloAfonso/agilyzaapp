import { queryOptions } from '@tanstack/react-query';
import { PERSIST_MAX_AGE } from '@/lib/query-client';
import { fetchBooking, fetchMyBookings, fetchReceivedRequests } from './api';

export const bookingKeys = {
  all: ['bookings'] as const,
  mine: (studentId: string) => [...bookingKeys.all, 'mine', studentId] as const,
  requests: (landlordId: string) => [...bookingKeys.all, 'requests', landlordId] as const,
  detail: (id: string) => [...bookingKeys.all, 'detail', id] as const,
};

export const bookingQueries = {
  mine: (studentId: string) =>
    queryOptions({
      queryKey: bookingKeys.mine(studentId),
      queryFn: () => fetchMyBookings(studentId),
      gcTime: PERSIST_MAX_AGE,
    }),
  requests: (landlordId: string) =>
    queryOptions({
      queryKey: bookingKeys.requests(landlordId),
      queryFn: () => fetchReceivedRequests(landlordId),
      gcTime: PERSIST_MAX_AGE,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: bookingKeys.detail(id),
      queryFn: () => fetchBooking(id),
      gcTime: PERSIST_MAX_AGE,
    }),
};
