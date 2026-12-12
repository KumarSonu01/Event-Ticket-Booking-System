import { describe, expect, it } from 'vitest';
import {
  availabilityLabel,
  catalogueAvailabilityLabel,
  categoryLabel,
  eventActionLabel,
  eventStatus,
  formatDateTime,
  formatDay,
  formatLongDay,
  formatMoney,
  formatTime,
  hasStarted,
  initials,
} from './format';
import { makeEvent } from '../test/utils';

describe('formatMoney', () => {
  it('renders paise as grouped Indian rupees', () => {
    expect(formatMoney(45_000)).toBe('₹450');
    expect(formatMoney(120_000)).toBe('₹1,200');
  });
});

describe('date helpers', () => {
  const iso = '2026-12-19T14:00:00.000Z';

  it('formats dates in Asia/Kolkata', () => {
    expect(formatDay(iso)).toBe('Sat, 19 Dec');
    expect(formatLongDay(iso)).toBe('Saturday, 19 December');
    expect(formatTime(iso)).toBe('7:30 pm');
    expect(formatDateTime(iso)).toBe('Sat, 19 Dec, 7:30 pm');
  });

  it('detects events that have started', () => {
    expect(hasStarted(iso, new Date('2026-12-19T13:59:00.000Z'))).toBe(false);
    expect(hasStarted(iso, new Date('2026-12-19T14:00:00.000Z'))).toBe(true);
  });
});

describe('event display helpers', () => {
  it('prioritises started and sold-out states', () => {
    expect(eventStatus(makeEvent(), new Date('2026-12-19T13:59:00.000Z'))).toBe('AVAILABLE');
    expect(eventStatus(makeEvent(), new Date('2026-12-19T14:00:00.000Z'))).toBe('STARTED');
    expect(eventStatus(makeEvent({ seatsAvailable: 0 }), new Date('2026-12-01T00:00:00.000Z'))).toBe(
      'SOLD_OUT',
    );
  });

  it('writes availability and action labels', () => {
    expect(availabilityLabel(makeEvent())).toBe('Seated • 41 left');
    expect(catalogueAvailabilityLabel(makeEvent())).toBe('Seated • 41 seats');
    expect(availabilityLabel(makeEvent({ layout: 'STANDING' }))).toBe('Standing • 41 left');
    expect(availabilityLabel(makeEvent({ dateTime: '2020-01-01T00:00:00.000Z' }))).toBe('Started');
    expect(eventActionLabel(makeEvent())).toBe('Select Seats');
    expect(eventActionLabel(makeEvent({ layout: 'STANDING' }))).toBe('Book Pass');
    expect(eventActionLabel(makeEvent({ seatsAvailable: 0 }))).toBe('Sold Out');
  });

  it('combines category and layout labels', () => {
    expect(categoryLabel(makeEvent())).toBe('Comedy • Seated');
    expect(categoryLabel(makeEvent({ category: 'THEATRE', layout: 'STANDING' }))).toBe(
      'Theatre & Arts • Standing',
    );
  });

  it('builds initials', () => {
    expect(initials('Aarav Sharma')).toBe('AS');
    expect(initials('Stage Pass Admin')).toBe('SP');
    expect(initials('')).toBe('');
  });
});
