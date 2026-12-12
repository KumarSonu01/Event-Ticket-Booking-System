import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../shared/api';
import type { Booking } from '../../shared/types';

/** Envelope returned by `GET /api/bookings/me`. */
export interface BookingsResponse {
  bookings: Booking[];
  count: number;
}

/** Creates a booking for an event. */
export function bookTickets(eventId: string, tickets: number): Promise<Booking> {
  return apiFetch<Booking>(`/events/${encodeURIComponent(eventId)}/book`, {
    method: 'POST',
    body: JSON.stringify({ tickets }),
  });
}

/** Lists the signed-in customer's bookings. */
export function fetchMyBookings(): Promise<BookingsResponse> {
  return apiFetch<BookingsResponse>('/bookings/me');
}

/** Cancels a booking owned by the signed-in customer. */
export function cancelBooking(id: string): Promise<Booking> {
  return apiFetch<Booking>(`/bookings/${encodeURIComponent(id)}/cancel`, { method: 'POST' });
}

/** React Query hook for the customer dashboard. */
export function useMyBookings() {
  return useQuery({ queryKey: ['bookings', 'me'], queryFn: fetchMyBookings });
}

/** Mutation hook for creating a booking. */
export function useBookTickets(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tickets: number) => bookTickets(eventId, tickets),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] });
      void queryClient.invalidateQueries({ queryKey: ['event', eventId] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

/** Mutation hook for cancelling a booking. */
export function useCancelBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelBooking,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}
