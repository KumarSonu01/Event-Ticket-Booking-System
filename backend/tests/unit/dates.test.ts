import {
  endOfKolkataDayExclusive,
  hasStarted,
  parseDateOnlyToKolkataStart,
  toKolkataDateString,
} from '../../src/common/utils/dates';

describe('Asia/Kolkata date helpers', () => {
  it('parses a date-only value to the start of the Kolkata day in UTC', () => {
    const start = parseDateOnlyToKolkataStart('2026-03-10');
    expect(start?.toISOString()).toBe('2026-03-09T18:30:00.000Z');
  });

  it('returns the exclusive next-day bound for an inclusive end date', () => {
    const end = endOfKolkataDayExclusive('2026-03-10');
    expect(end?.toISOString()).toBe('2026-03-10T18:30:00.000Z');
  });

  it.each(['2026-02-31', '2026-13-01', '10-03-2026', 'not-a-date', '2026-3-1'])(
    'rejects invalid date-only value %s',
    (value) => {
      expect(parseDateOnlyToKolkataStart(value)).toBeNull();
    },
  );

  it('formats a UTC instant as its Kolkata calendar date', () => {
    expect(toKolkataDateString(new Date('2026-03-09T18:29:59.000Z'))).toBe('2026-03-09');
    expect(toKolkataDateString(new Date('2026-03-09T18:30:00.000Z'))).toBe('2026-03-10');
  });

  it('treats the exact event instant as started', () => {
    const now = new Date('2026-03-10T18:30:00.000Z');
    expect(hasStarted(now, now)).toBe(true);
    expect(hasStarted(new Date(now.getTime() + 1), now)).toBe(false);
  });
});
