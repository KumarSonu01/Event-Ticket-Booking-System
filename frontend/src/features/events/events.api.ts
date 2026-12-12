import { useQuery } from '@tanstack/react-query';
import { apiFetch, toQuery } from '../../shared/api';
import type { Event, EventLayout, EventSearchFilters } from '../../shared/types';

/** Envelope returned by the event collection endpoints. */
export interface EventsResponse {
  events: Event[];
  count: number;
}

/** Category chips exactly as grouped in the reference design. */
export const CATEGORY_FILTERS = [
  { id: '', label: 'All Events' },
  { id: 'CONCERT,COMEDY', label: 'Music & Comedy' },
  { id: 'THEATRE', label: 'Theatre & Arts' },
  { id: 'SPORTS', label: 'Sports' },
  { id: 'CONFERENCE', label: 'Tech & Business' },
  { id: 'FESTIVAL', label: 'Festivals' },
] as const;

/** Fetches upcoming events, optionally filtered through the search endpoint. */
export function fetchEvents(filters: EventSearchFilters = {}): Promise<EventsResponse> {
  return apiFetch<EventsResponse>(`/events/search${toQuery({ ...filters })}`);
}

/** Fetches one event by id. */
export function fetchEvent(id: string): Promise<Event> {
  return apiFetch<Event>(`/events/${encodeURIComponent(id)}`);
}

/** Filters events by seating layout on the client (the API has no layout param). */
export function filterByLayout(events: Event[], layout: EventLayout | 'ALL'): Event[] {
  if (layout === 'ALL') return events;
  return events.filter((event) => event.layout === layout);
}

/** React Query hook for the event catalogue. */
export function useEvents(filters: EventSearchFilters) {
  return useQuery({
    queryKey: ['events', filters],
    queryFn: () => fetchEvents(filters),
  });
}

/** React Query hook for a single event. */
export function useEvent(id: string) {
  return useQuery({
    queryKey: ['event', id],
    queryFn: () => fetchEvent(id),
    enabled: Boolean(id),
  });
}
