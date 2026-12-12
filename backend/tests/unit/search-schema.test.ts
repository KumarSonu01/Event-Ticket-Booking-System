import {
  adminListQuerySchema,
  searchQuerySchema,
  toSearchFilters,
} from '../../src/modules/events/event.schemas';
import { buildUpcomingWhere } from '../../src/modules/events/event.repository';

describe('searchQuerySchema', () => {
  it('parses every supported parameter together', () => {
    const parsed = searchQuerySchema.parse({
      name: 'echo',
      venue: 'arena',
      category: 'CONCERT,COMEDY',
      dateFrom: '2026-03-01',
      dateTo: '2026-03-31',
      minPrice: '500',
      maxPrice: '1500',
    });
    expect(parsed.category).toEqual(['CONCERT', 'COMEDY']);
    expect(parsed.minPrice).toBe(500);
  });

  it.each([
    { category: 'OPERA' },
    { dateFrom: '01-03-2026' },
    { dateTo: '2026-02-30' },
    { minPrice: '12.5' },
    { maxPrice: '-1' },
    { unknown: 'x' },
  ])('rejects invalid query %p', (query) => {
    expect(searchQuerySchema.safeParse(query).success).toBe(false);
  });

  it('rejects minPrice greater than maxPrice', () => {
    const result = searchQuerySchema.safeParse({ minPrice: '2000', maxPrice: '1000' });
    expect(result.success).toBe(false);
  });

  it('rejects dateFrom after dateTo', () => {
    const result = searchQuerySchema.safeParse({ dateFrom: '2026-04-02', dateTo: '2026-04-01' });
    expect(result.success).toBe(false);
  });

  it('applies the Kolkata calendar boundary when converting dates', () => {
    const query = searchQuerySchema.parse({ dateFrom: '2026-03-10', dateTo: '2026-03-10' });
    const filters = toSearchFilters(query);
    expect(filters.dateFrom?.toISOString()).toBe('2026-03-09T18:30:00.000Z');
    expect(filters.dateToExclusive?.toISOString()).toBe('2026-03-10T18:30:00.000Z');
  });

  it('converts whole rupees to paise', () => {
    const query = searchQuerySchema.parse({ minPrice: '120', maxPrice: '450' });
    const filters = toSearchFilters(query);
    expect(filters.minPriceCents).toBe(12_000);
    expect(filters.maxPriceCents).toBe(45_000);
  });
});

describe('adminListQuerySchema', () => {
  it('only accepts name, venue and category filters', () => {
    expect(adminListQuerySchema.safeParse({ name: 'SP-100' }).success).toBe(true);
    expect(adminListQuerySchema.safeParse({ minPrice: '10' }).success).toBe(false);
  });
});

describe('buildUpcomingWhere', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  it('always restricts to future events', () => {
    expect(buildUpcomingWhere({}, now).dateTime).toEqual({ gt: now });
  });

  it('matches the name against the event name or the event code', () => {
    const where = buildUpcomingWhere({ name: 'SP-100' }, now);
    expect(where.OR).toEqual([
      { name: { contains: 'SP-100', mode: 'insensitive' } },
      { eventCode: { contains: 'SP-100', mode: 'insensitive' } },
    ]);
  });

  it('combines date and price filters with upcoming-only', () => {
    const where = buildUpcomingWhere(
      {
        dateFrom: new Date('2026-02-01T00:00:00.000Z'),
        dateToExclusive: new Date('2026-03-01T00:00:00.000Z'),
        minPriceCents: 10_000,
        maxPriceCents: 20_000,
        categories: ['COMEDY'],
      },
      now,
    );
    expect(where.dateTime).toEqual({
      gt: now,
      gte: new Date('2026-02-01T00:00:00.000Z'),
      lt: new Date('2026-03-01T00:00:00.000Z'),
    });
    expect(where.priceCents).toEqual({ gte: 10_000, lte: 20_000 });
    expect(where.category).toEqual({ in: ['COMEDY'] });
  });
});
