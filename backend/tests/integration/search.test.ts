import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { createEvent, createUser, resetDatabase, tokenFor } from '../helpers/db';

let app: Express;
let auth: { Authorization: string };

beforeAll(() => {
  app = createApp();
});

beforeEach(async () => {
  await resetDatabase();
  const customer = await createUser();
  auth = { Authorization: `Bearer ${tokenFor(customer)}` };
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function seedEvents(): Promise<void> {
  await createEvent({
    eventCode: 'SP-100',
    name: 'Midnight Echoes',
    venue: 'Chakradharpur Arena',
    category: 'CONCERT',
    priceCents: 120_000,
    dateTime: new Date('2030-03-10T14:30:00.000Z'),
  });
  await createEvent({
    eventCode: 'MB-201',
    name: 'Laughing Matter',
    venue: 'The Laugh Club',
    category: 'COMEDY',
    priceCents: 50_000,
    dateTime: new Date('2030-03-15T14:30:00.000Z'),
  });
  await createEvent({
    eventCode: 'TC-310',
    name: 'Hamlet Reimagined',
    venue: 'Chakradharpur Theatre',
    category: 'THEATRE',
    priceCents: 80_000,
    dateTime: new Date('2030-04-01T14:30:00.000Z'),
  });
  await createEvent({
    eventCode: 'OLD-1',
    name: 'Yesterday Once More',
    venue: 'Chakradharpur Arena',
    category: 'CONCERT',
    priceCents: 90_000,
    dateTime: new Date('2020-01-01T14:30:00.000Z'),
  });
}

async function search(query: string) {
  return request(app).get(`/api/events/search?${query}`).set(auth);
}

describe('GET /api/events/search', () => {
  beforeEach(seedEvents);

  it('matches a case-insensitive partial name', async () => {
    const response = await search('name=midNIGHT');
    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { eventCode: string }) => event.eventCode)).toEqual(['SP-100']);
  });

  it('matches the event code through the name parameter', async () => {
    const response = await search('name=SP-100');
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].eventCode).toBe('SP-100');
  });

  it('matches a case-insensitive partial venue', async () => {
    const response = await search('venue=laugh');
    expect(response.body.events[0].eventCode).toBe('MB-201');
  });

  it('filters by a single category and by comma-separated categories', async () => {
    const single = await search('category=COMEDY');
    const multiple = await search('category=CONCERT,THEATRE');
    expect(single.body.events.map((event: { eventCode: string }) => event.eventCode)).toEqual(['MB-201']);
    expect(multiple.body.events.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'SP-100',
      'TC-310',
    ]);
  });

  it('treats dateFrom and dateTo as inclusive Kolkata calendar dates', async () => {
    await createEvent({
      eventCode: 'BOUND-1',
      name: 'Late Night Kolkata',
      dateTime: new Date('2030-03-10T18:29:00.000Z'),
    });
    await createEvent({
      eventCode: 'BOUND-2',
      name: 'Midnight Boundary',
      dateTime: new Date('2030-03-10T18:31:00.000Z'),
    });

    const inclusive = await search('dateFrom=2030-03-10&dateTo=2030-03-10');
    const codes = inclusive.body.events.map((event: { eventCode: string }) => event.eventCode);
    expect(codes).toContain('BOUND-1');
    expect(codes).not.toContain('BOUND-2');

    const nextDay = await search('dateFrom=2030-03-11&dateTo=2030-03-11');
    expect(nextDay.body.events.map((event: { eventCode: string }) => event.eventCode)).toContain('BOUND-2');
  });

  it('treats minPrice and maxPrice as inclusive whole rupees', async () => {
    const exact = await search('minPrice=1200&maxPrice=1200');
    expect(exact.body.events.map((event: { eventCode: string }) => event.eventCode)).toEqual(['SP-100']);

    const range = await search('minPrice=500&maxPrice=800');
    expect(range.body.events.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'MB-201',
      'TC-310',
    ]);
  });

  it('combines filters', async () => {
    const response = await search('name=a&venue=chakradharpur&category=CONCERT,THEATRE&minPrice=700&maxPrice=1500');
    expect(response.body.events.map((event: { eventCode: string }) => event.eventCode)).toEqual(['TC-310']);
  });

  it('never returns past events', async () => {
    const response = await search('name=Yesterday');
    expect(response.body.count).toBe(0);
  });

  it.each([
    ['non-date value', 'dateFrom=hello'],
    ['invalid calendar date', 'dateTo=2030-02-30'],
    ['unknown category', 'category=OPERA'],
    ['non-numeric price', 'minPrice=cheap'],
    ['fractional price', 'maxPrice=10.5'],
    ['min greater than max', 'minPrice=5000&maxPrice=100'],
    ['start after end', 'dateFrom=2030-05-01&dateTo=2030-04-01'],
    ['unsupported parameter', 'sort=name'],
  ])('returns 400 VALIDATION_ERROR for %s', async (_label, query) => {
    const response = await search(query);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details.length).toBeGreaterThan(0);
  });
});
