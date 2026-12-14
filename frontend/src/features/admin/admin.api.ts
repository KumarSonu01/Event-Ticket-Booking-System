import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
<<<<<<< HEAD
import { apiFetch, toQuery } from '../../shared/api';
import type {
  Event,
  EventCategory,
  EventLayout,
  EventPublicationStatus,
} from '../../shared/types';
=======
import { adminFetch, toQuery } from '../../shared/api';
import type { Event, EventCategory, EventLayout, EventSearchFilters } from '../../shared/types';
>>>>>>> origin/main

/** Payload used to create an event from the organiser console. */
export interface CreateEventPayload {
  eventCode: string;
  name: string;
  headliner?: string;
  venue: string;
  description?: string | null;
  category: EventCategory;
  layout: EventLayout;
  dateTime: string;
  priceCents: number;
  seatsAvailable: number;
  status: EventPublicationStatus;
  imageDataUrl?: string | null;
}

/** Fields the organiser console can change on an existing event. */
export type UpdateEventPayload = Partial<CreateEventPayload>;

<<<<<<< HEAD
/** Server-side filters offered by the admin event list. */
export interface AdminEventFilters {
  name?: string;
  venue?: string;
  category?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}

/** Lists every event, including drafts, cancelled and past ones. */
export function fetchAllEvents(filters: AdminEventFilters = {}) {
  return apiFetch<{ events: Event[]; count: number }>(
=======
/**
 * Lists every event, including past and sold-out ones. All admin calls go
 * through the cookie-authenticated client, which adds credentials and the
 * anti-CSRF header.
 */
export function fetchAllEvents(filters: Pick<EventSearchFilters, 'name' | 'venue' | 'category'> = {}) {
  return adminFetch<{ events: Event[]; count: number }>(
>>>>>>> origin/main
    `/admin/events${toQuery(filters as Record<string, string | undefined>)}`,
  );
}

<<<<<<< HEAD
/** Reads a single event from the organiser console. */
export function fetchAdminEvent(id: string): Promise<Event> {
  return apiFetch<Event>(`/admin/events/${encodeURIComponent(id)}`);
=======
/** Publishes a new event. */
export function createEvent(payload: CreateEventPayload): Promise<Event> {
  return adminFetch<Event>('/events', { method: 'POST', body: JSON.stringify(payload) });
>>>>>>> origin/main
}

/** Creates a draft, published or cancelled event. */
export function createEvent(payload: CreateEventPayload): Promise<Event> {
  return apiFetch<Event>('/admin/events', { method: 'POST', body: JSON.stringify(payload) });
}

/** Replaces an event's details. */
export function updateEvent(id: string, payload: UpdateEventPayload): Promise<Event> {
<<<<<<< HEAD
  return apiFetch<Event>(`/admin/events/${encodeURIComponent(id)}`, {
=======
  return adminFetch<Event>(`/events/${encodeURIComponent(id)}`, {
>>>>>>> origin/main
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/** Patches a single field such as `status`. */
export function patchEvent(id: string, payload: UpdateEventPayload): Promise<Event> {
  return apiFetch<Event>(`/admin/events/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

/** Deletes an event. Events with bookings are soft-deleted by the API. */
export function deleteEvent(id: string): Promise<void> {
<<<<<<< HEAD
  return apiFetch<void>(`/admin/events/${encodeURIComponent(id)}`, { method: 'DELETE' });
=======
  return adminFetch<void>(`/events/${encodeURIComponent(id)}`, { method: 'DELETE' });
>>>>>>> origin/main
}

/** Adds seats to the live inventory. */
export function addSeats(id: string, seats: number): Promise<Event> {
<<<<<<< HEAD
  return apiFetch<Event>(`/admin/events/${encodeURIComponent(id)}/add-seats`, {
=======
  return adminFetch<Event>(`/events/${encodeURIComponent(id)}/add-seats`, {
>>>>>>> origin/main
    method: 'POST',
    body: JSON.stringify({ seats }),
  });
}

/** React Query hook for the admin event list. */
export function useAdminEvents(filters: AdminEventFilters = {}) {
  return useQuery({ queryKey: ['admin-events', filters], queryFn: () => fetchAllEvents(filters) });
}

/** Invalidates every event query after an admin mutation. */
function useInvalidateEvents() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['admin-events'] });
    void queryClient.invalidateQueries({ queryKey: ['events'] });
    void queryClient.invalidateQueries({ queryKey: ['event'] });
  };
}

/** Admin event mutations grouped for the console. */
export function useAdminMutations() {
  const invalidate = useInvalidateEvents();
  const create = useMutation({ mutationFn: createEvent, onSuccess: invalidate });
  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateEventPayload }) =>
      updateEvent(id, payload),
    onSuccess: invalidate,
  });
  const patch = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateEventPayload }) =>
      patchEvent(id, payload),
    onSuccess: invalidate,
  });
  const remove = useMutation({ mutationFn: deleteEvent, onSuccess: invalidate });
  const seats = useMutation({
    mutationFn: ({ id, seats: count }: { id: string; seats: number }) => addSeats(id, count),
    onSuccess: invalidate,
  });
  return { create, update, patch, remove, seats };
}
