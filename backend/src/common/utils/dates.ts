import { DEFAULT_TIMEZONE } from '../constants';

const KOLKATA_OFFSET = '+05:30';
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Parses a strict `YYYY-MM-DD` string into a UTC instant representing the
 * start of that calendar day in Asia/Kolkata (UTC+05:30).
 *
 * @returns The instant, or `null` when the value is not a valid calendar date.
 */
export function parseDateOnlyToKolkataStart(value: string): Date | null {
  if (!DATE_ONLY_PATTERN.test(value)) {
    return null;
  }
  const candidate = new Date(`${value}T00:00:00.000${KOLKATA_OFFSET}`);
  if (Number.isNaN(candidate.getTime())) {
    return null;
  }
  // Reject rollovers such as 2026-02-31.
  const [year, month, day] = value.split('-').map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null;
  }
  return candidate;
}

/**
 * Returns the exclusive upper bound (start of the next Kolkata day) for an
 * inclusive `dateTo` filter value.
 */
export function endOfKolkataDayExclusive(value: string): Date | null {
  const start = parseDateOnlyToKolkataStart(value);
  if (!start) {
    return null;
  }
  return new Date(start.getTime() + 24 * 60 * 60 * 1000);
}

/** Formats a Date as a `YYYY-MM-DD` calendar date in Asia/Kolkata. */
export function toKolkataDateString(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: DEFAULT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/** True when the event instant is at or before now. */
export function hasStarted(dateTime: Date, now: Date = new Date()): boolean {
  return dateTime.getTime() <= now.getTime();
}
