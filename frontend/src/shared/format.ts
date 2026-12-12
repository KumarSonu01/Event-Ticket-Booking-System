import type { Event, EventCategory, EventLayout } from './types';

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** Formats paise as grouped Indian rupees, e.g. ₹1,200. */
export function formatMoney(paise: number): string {
  return rupees.format(paise / 100);
}

const dayFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

const dayLongFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const timeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  hour: 'numeric',
  minute: '2-digit',
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

/** "Sat, 19 Dec" in Asia/Kolkata. */
export function formatDay(iso: string): string {
  return dayFormatter.format(new Date(iso));
}

/** "Saturday, 19 December" in Asia/Kolkata. */
export function formatLongDay(iso: string): string {
  return dayLongFormatter.format(new Date(iso));
}

/** "7:30 pm" in Asia/Kolkata. */
export function formatTime(iso: string): string {
  return timeFormatter.format(new Date(iso));
}

/** "Sat, 19 Dec, 7:30 pm" in Asia/Kolkata. */
export function formatDateTime(iso: string): string {
  return dateTimeFormatter.format(new Date(iso));
}

/** True when the event is at or before now. */
export function hasStarted(iso: string, now: Date = new Date()): boolean {
  return new Date(iso).getTime() <= now.getTime();
}

/** Visual status used by badges and action buttons. */
export type EventStatus = 'STARTED' | 'SOLD_OUT' | 'AVAILABLE';

/** Derives the display status for an event. */
export function eventStatus(event: Pick<Event, 'dateTime' | 'seatsAvailable'>, now?: Date): EventStatus {
  if (hasStarted(event.dateTime, now)) return 'STARTED';
  if (event.seatsAvailable <= 0) return 'SOLD_OUT';
  return 'AVAILABLE';
}

/** Badge copy for an event card. */
export function availabilityLabel(event: Pick<Event, 'dateTime' | 'seatsAvailable' | 'layout'>): string {
  const status = eventStatus(event);
  if (status === 'STARTED') return 'Started';
  if (status === 'SOLD_OUT') return 'Sold Out';
  const label = event.layout === 'SEATED' ? 'Seated' : 'Standing';
  return `${label} • ${event.seatsAvailable} left`;
}

/** Badge copy used on the events catalogue (seats vs left). */
export function catalogueAvailabilityLabel(
  event: Pick<Event, 'dateTime' | 'seatsAvailable' | 'layout'>,
): string {
  const status = eventStatus(event);
  if (status === 'STARTED') return 'Started';
  if (status === 'SOLD_OUT') return 'Sold Out • 0 seats';
  const label = event.layout === 'SEATED' ? 'Seated' : 'Standing';
  return `${label} • ${event.seatsAvailable} seats`;
}

/** Action label for a card. */
export function eventActionLabel(event: Pick<Event, 'dateTime' | 'seatsAvailable' | 'layout'>): string {
  const status = eventStatus(event);
  if (status === 'STARTED') return 'Started';
  if (status === 'SOLD_OUT') return 'Sold Out';
  return event.layout === 'SEATED' ? 'Select Seats' : 'Book Pass';
}

/** Human category label. */
export const CATEGORY_LABELS: Record<EventCategory, string> = {
  CONCERT: 'Live Music',
  COMEDY: 'Comedy',
  THEATRE: 'Theatre & Arts',
  SPORTS: 'Sports & Matches',
  CONFERENCE: 'Tech & Business',
  FESTIVAL: 'Festivals & Culture',
};

/** Category badge label combining type and layout. */
export function categoryLabel(event: Pick<Event, 'category' | 'layout'>): string {
  const base = CATEGORY_LABELS[event.category];
  return `${base} • ${event.layout === 'SEATED' ? 'Seated' : 'Standing'}`;
}

/** Layout label. */
export function layoutLabel(layout: EventLayout): string {
  return layout === 'SEATED' ? 'Seated' : 'Standing';
}

/** Initials for an avatar fallback. */
export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Derives a deterministic pseudo-random number from a string seed. */
export function seededValue(seed: string, index: number): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return (hash + index * 2654435761) % 1000;
}
