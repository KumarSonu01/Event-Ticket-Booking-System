import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import {
  createBooking,
  createEvent,
  createUser,
  resetDatabase,
  tokenFor,
} from '../helpers/db';

let app: Express;

beforeAll(() => {
  app = createApp();
});

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
});

function bookAs(token: string, eventId: string, body: object) {
  return request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${token}`).send(body);
}

describe('POST /api/events/:id/book', () => {
  it('creates a CONFIRMED booking with a generated reference and stored total', async () => {
    const customer = await createUser();
    const event = await createEvent({ priceCents: 120_000, seatsAvailable: 10 });

    const response = await bookAs(tokenFor(customer), event.id, { tickets: 3 });

    expect(response.status).toBe(201);
    expect(response.body.reference).toMatch(/^TKT-\d{4}$/);
    expect(response.body.status).toBe('CONFIRMED');
    expect(response.body.tickets).toBe(3);
    expect(response.body.totalPriceCents).toBe(360_000);
    expect(response.body.event.id).toBe(event.id);

    const stored = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(stored.seatsAvailable).toBe(7);
  });

  it.each([0, -1, 1.5, '2', null])('rejects invalid ticket count %p and leaves seats untouched', async (tickets) => {
    const customer = await createUser();
    const event = await createEvent({ seatsAvailable: 10 });
    const response = await bookAs(tokenFor(customer), event.id, { tickets });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_TICKET_COUNT');
    const stored = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(stored.seatsAvailable).toBe(10);
  });

  it('rejects more than six tickets per booking', async () => {
    const customer = await createUser();
    const event = await createEvent({ seatsAvailable: 50 });
    const response = await bookAs(tokenFor(customer), event.id, { tickets: 7 });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_TICKET_COUNT');
  });

  it('rejects a booking above available seats with 409 INSUFFICIENT_SEATS', async () => {
    const customer = await createUser();
    const event = await createEvent({ seatsAvailable: 3 });
    const response = await bookAs(tokenFor(customer), event.id, { tickets: 4 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INSUFFICIENT_SEATS');
    const stored = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(stored.seatsAvailable).toBe(3);
  });

  it('rejects booking a started event with 409 EVENT_STARTED', async () => {
    const customer = await createUser();
    const event = await createEvent({ dateTime: new Date(Date.now() - 60_000) });
    const response = await bookAs(tokenFor(customer), event.id, { tickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_STARTED');
  });

  it('404s for an unknown event', async () => {
    const customer = await createUser();
    const response = await bookAs(
      tokenFor(customer),
      '00000000-0000-0000-0000-000000000000',
      { tickets: 1 },
    );
    expect(response.status).toBe(404);
  });

  it('rejects an admin with 403', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const event = await createEvent();
    const response = await bookAs(tokenFor(admin), event.id, { tickets: 1 });
    expect(response.status).toBe(403);
    expect(response.body.error.message).toMatch(/customer access/i);
  });
});

describe('GET /api/bookings/me', () => {
  it('returns only the callerâ€™s bookings, newest first, with event details', async () => {
    const customer = await createUser();
    const other = await createUser();
    const event = await createEvent({ name: 'Echoes' });
    const event2 = await createEvent({ name: 'Second Show', eventCode: 'SP-222' });
    const older = await createBooking(customer.id, event.id, { bookedAt: new Date('2026-01-01') });
    const newer = await createBooking(customer.id, event2.id, { bookedAt: new Date('2026-02-01'), reference: 'TKT-2222' });
    await createBooking(other.id, event.id, { reference: 'TKT-3333' });

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${tokenFor(customer)}`);

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);
    expect(response.body.bookings.map((booking: { id: string }) => booking.id)).toEqual([newer.id, older.id]);
    expect(response.body.bookings[0].event.name).toBe('Second Show');
  });

  it('rejects an admin with 403', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${tokenFor(admin)}`);
    expect(response.status).toBe(403);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels a booking and restores the seats exactly', async () => {
    const customer = await createUser();
    const event = await createEvent({ seatsAvailable: 5 });
    const booking = await createBooking(customer.id, event.id, { tickets: 2 });

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${tokenFor(customer)}`);

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('CANCELLED');
    expect(response.body.cancelledAt).toEqual(expect.any(String));
    const stored = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(stored.seatsAvailable).toBe(7);
  });

  it('forbids cancelling someone elseâ€™s booking with 403', async () => {
    const owner = await createUser();
    const stranger = await createUser();
    const event = await createEvent();
    const booking = await createBooking(owner.id, event.id);

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${tokenFor(stranger)}`);

    expect(response.status).toBe(403);
    expect(response.body.error.message).toMatch(/own bookings/i);
  });

  it('rejects cancelling twice with 409 ALREADY_CANCELLED', async () => {
    const customer = await createUser();
    const event = await createEvent();
    const booking = await createBooking(customer.id, event.id, {
      status: 'CANCELLED',
      cancelledAt: new Date(),
    });

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${tokenFor(customer)}`);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('ALREADY_CANCELLED');
  });

  it('rejects cancelling after the event started with 409 EVENT_STARTED', async () => {
    const customer = await createUser();
    const event = await createEvent({ dateTime: new Date(Date.now() - 60_000) });
    const booking = await createBooking(customer.id, event.id);

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${tokenFor(customer)}`);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_STARTED');
  });

  it('404s for an unknown booking', async () => {
    const customer = await createUser();
    const response = await request(app)
      .post('/api/bookings/00000000-0000-0000-0000-000000000000/cancel')
      .set('Authorization', `Bearer ${tokenFor(customer)}`);
    expect(response.status).toBe(404);
  });

  it('rejects an admin with 403', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const owner = await createUser();
    const event = await createEvent();
    const booking = await createBooking(owner.id, event.id);

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(response.status).toBe(403);
  });
});

describe('concurrency', () => {
  it('never oversells the last seat under concurrent bookings', async () => {
    const first = await createUser();
    const second = await createUser();
    const event = await createEvent({ seatsAvailable: 1 });

    const responses = await Promise.all([
      bookAs(tokenFor(first), event.id, { tickets: 1 }),
      bookAs(tokenFor(second), event.id, { tickets: 1 }),
    ]);

    const statuses = responses.map((response) => response.status).sort();
    expect(statuses).toEqual([201, 409]);
    const failed = responses.find((response) => response.status === 409);
    expect(failed?.body.error.code).toBe('INSUFFICIENT_SEATS');

    const stored = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(stored.seatsAvailable).toBe(0);
    expect(await prisma.booking.count({ where: { eventId: event.id } })).toBe(1);
  });

  it('only lets one of two concurrent cancels win and restores seats once', async () => {
    const customer = await createUser();
    const event = await createEvent({ seatsAvailable: 0 });
    const booking = await createBooking(customer.id, event.id, { tickets: 2 });

    const responses = await Promise.all([
      request(app).post(`/api/bookings/${booking.id}/cancel`).set('Authorization', `Bearer ${tokenFor(customer)}`),
      request(app).post(`/api/bookings/${booking.id}/cancel`).set('Authorization', `Bearer ${tokenFor(customer)}`),
    ]);

    const statuses = responses.map((response) => response.status).sort();
    expect(statuses).toEqual([200, 409]);
    const failed = responses.find((response) => response.status === 409);
    expect(failed?.body.error.code).toBe('ALREADY_CANCELLED');

    const stored = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(stored.seatsAvailable).toBe(2);
  });
});
