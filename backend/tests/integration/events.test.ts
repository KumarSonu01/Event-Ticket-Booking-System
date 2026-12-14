import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import {
  createBooking,
  createEvent,
  createUser,
  adminSessionHeaders,
  eventData,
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

function futureIso(days = 10): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

describe('event writes are admin-only', () => {
  it('lets an admin create an event', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const payload = {
      ...eventData(),
      description: 'An event description',
      dateTime: futureIso(),
    };
    const response = await request(app)
      .post('/api/events')
      .set(await adminSessionHeaders(admin))
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ eventCode: payload.eventCode, seatsAvailable: 40 });
    const saved = await prisma.event.findUnique({ where: { id: response.body.id } });
    expect(saved).toMatchObject({
      eventCode: payload.eventCode,
      description: payload.description ?? null,
    });
  });

  it('rejects a duplicate event code with 409 DUPLICATE_EVENT_CODE', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    await createEvent({ eventCode: 'SP-777' });
    const response = await request(app)
      .post('/api/events')
      .set(await adminSessionHeaders(admin))
      .send({ ...eventData({ eventCode: 'SP-777' }), dateTime: futureIso() });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('DUPLICATE_EVENT_CODE');
  });

  it('validates the create payload', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const response = await request(app)
      .post('/api/events')
      .set(await adminSessionHeaders(admin))
      .send({ eventCode: 'X' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a customer on every admin route with 403', async () => {
    const customer = await createUser();
    const event = await createEvent();
    const auth = { Authorization: `Bearer ${tokenFor(customer)}` };

    const create = await request(app).post('/api/events').set(auth).send({ ...eventData(), dateTime: futureIso() });
    const update = await request(app).put(`/api/events/${event.id}`).set(auth).send({ name: 'Nope' });
    const remove = await request(app).delete(`/api/events/${event.id}`).set(auth);
    const seats = await request(app).post(`/api/events/${event.id}/add-seats`).set(auth).send({ seats: 10 });
    const adminList = await request(app).get('/api/admin/events').set(auth);

    for (const response of [create, update, remove, seats, adminList]) {
      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
      expect(response.body.error.message).toMatch(/admin access/i);
    }
  });
});

describe('GET /api/events', () => {
  it('returns only upcoming events ordered by soonest first', async () => {
    const customer = await createUser();
    const later = await createEvent({
      eventCode: 'SP-200',
      dateTime: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
    });
    const sooner = await createEvent({
      eventCode: 'SP-100',
      dateTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    });
    await createEvent({ eventCode: 'SP-000', dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000) });

    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${tokenFor(customer)}`);

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);
    expect(response.body.events.map((event: { id: string }) => event.id)).toEqual([sooner.id, later.id]);
  });

  it('serves a single event and 404s for an unknown id', async () => {
    const customer = await createUser();
    const event = await createEvent();
    const found = await request(app)
      .get(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${tokenFor(customer)}`);
    const missing = await request(app)
      .get('/api/events/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${tokenFor(customer)}`);

    expect(found.status).toBe(200);
    expect(found.body.id).toBe(event.id);
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
  });
});

describe('PUT /api/events/:id', () => {
  it('partially updates an event', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const event = await createEvent({ name: 'Old Name' });
    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set(await adminSessionHeaders(admin))
      .send({ name: 'New Name', seatsAvailable: 12 });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ name: 'New Name', seatsAvailable: 12, eventCode: event.eventCode });
  });

  it('rejects an event code already used by another event', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    await createEvent({ eventCode: 'SP-AAA' });
    const second = await createEvent({ eventCode: 'SP-BBB' });
    const response = await request(app)
      .put(`/api/events/${second.id}`)
      .set(await adminSessionHeaders(admin))
      .send({ eventCode: 'SP-AAA' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('DUPLICATE_EVENT_CODE');
  });

  it('allows keeping the same event code and 404s for unknown events', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const event = await createEvent({ eventCode: 'SP-KEEP' });
    const keep = await request(app)
      .put(`/api/events/${event.id}`)
      .set(await adminSessionHeaders(admin))
      .send({ eventCode: 'SP-KEEP' });
    const missing = await request(app)
      .put('/api/events/00000000-0000-0000-0000-000000000000')
      .set(await adminSessionHeaders(admin))
      .send({ name: 'Nope' });

    expect(keep.status).toBe(200);
    expect(missing.status).toBe(404);
  });
});

describe('DELETE /api/events/:id', () => {
  it('deletes an event without confirmed bookings', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const event = await createEvent();
    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set(await adminSessionHeaders(admin));
    expect(response.status).toBe(204);
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toBeNull();
  });

  it('protects events with confirmed bookings with 409 EVENT_HAS_BOOKINGS', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const customer = await createUser();
    const event = await createEvent();
    await createBooking(customer.id, event.id);

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set(await adminSessionHeaders(admin));

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_HAS_BOOKINGS');
  });

  it('archives an event with confirmed bookings without deleting their records', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const customer = await createUser();
    const event = await createEvent();
    const booking = await createBooking(customer.id, event.id);
    const adminAuth = await adminSessionHeaders(admin);
    const customerAuth = `Bearer ${tokenFor(customer)}`;

    const deletion = await request(app)
      .delete(`/api/events/${event.id}`)
      .set(adminAuth);
    const archive = await request(app)
      .post(`/api/events/${event.id}/archive`)
      .set(adminAuth);
    const publicList = await request(app).get('/api/events').set('Authorization', customerAuth);
    const publicDetails = await request(app)
      .get(`/api/events/${event.id}`)
      .set('Authorization', customerAuth);
    const newBooking = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', customerAuth)
      .send({ tickets: 1 });

    expect(deletion.status).toBe(409);
    expect(deletion.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    expect(archive.status).toBe(200);
    expect(archive.body.archivedAt).toEqual(expect.any(String));
    expect(publicList.body.events).not.toContainEqual(expect.objectContaining({ id: event.id }));
    expect(publicDetails.status).toBe(404);
    expect(newBooking.status).toBe(409);
    expect(newBooking.body.error.code).toBe('EVENT_ARCHIVED');
    expect(await prisma.booking.findUnique({ where: { id: booking.id } })).not.toBeNull();
    expect(
      await prisma.adminAuditLog.count({
        where: { adminId: admin.id, action: 'EVENT_ARCHIVE', entityId: event.id },
      }),
    ).toBe(1);
  });

  it('deletes cancelled bookings along with the event', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const customer = await createUser();
    const event = await createEvent();
    await createBooking(customer.id, event.id, { status: 'CANCELLED', cancelledAt: new Date() });

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set(await adminSessionHeaders(admin));

    expect(response.status).toBe(204);
    expect(await prisma.booking.count({ where: { eventId: event.id } })).toBe(0);
  });

  it('404s for an unknown event', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const response = await request(app)
      .delete('/api/events/00000000-0000-0000-0000-000000000000')
      .set(await adminSessionHeaders(admin));
    expect(response.status).toBe(404);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('adds seats', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const event = await createEvent({ seatsAvailable: 10 });
    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(await adminSessionHeaders(admin))
      .send({ seats: 15 });
    expect(response.status).toBe(200);
    expect(response.body.seatsAvailable).toBe(25);
  });

  it.each([0, -3, 1.5])('rejects invalid seat count %p', async (seats) => {
    const admin = await createUser({ role: 'ADMIN' });
    const event = await createEvent();
    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(await adminSessionHeaders(admin))
      .send({ seats });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('404s for an unknown event', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const response = await request(app)
      .post('/api/events/00000000-0000-0000-0000-000000000000/add-seats')
      .set(await adminSessionHeaders(admin))
      .send({ seats: 1 });
    expect(response.status).toBe(404);
  });
});

describe('GET /api/admin/events', () => {
  it('lists past and upcoming events newest first', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const past = await createEvent({ eventCode: 'SP-PAST', dateTime: new Date(Date.now() - 86_400_000) });
    const future = await createEvent({ eventCode: 'SP-FUT', dateTime: new Date(Date.now() + 86_400_000) });

    const response = await request(app)
      .get('/api/admin/events')
      .set(await adminSessionHeaders(admin));

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);
    expect(response.body.events.map((event: { id: string }) => event.id)).toEqual([future.id, past.id]);
  });

  it('filters by name, venue and category', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    await createEvent({ eventCode: 'SP-100', name: 'Echoes', venue: 'Arena', category: 'CONCERT' });
    await createEvent({ eventCode: 'MB-201', name: 'Laughs', venue: 'Club', category: 'COMEDY' });

    const byCode = await request(app)
      .get('/api/admin/events?name=SP-100')
      .set(await adminSessionHeaders(admin));
    const byVenue = await request(app)
      .get('/api/admin/events?venue=club')
      .set(await adminSessionHeaders(admin));
    const byCategory = await request(app)
      .get('/api/admin/events?category=COMEDY')
      .set(await adminSessionHeaders(admin));

    expect(byCode.body.events).toHaveLength(1);
    expect(byCode.body.events[0].eventCode).toBe('SP-100');
    expect(byVenue.body.events[0].eventCode).toBe('MB-201');
    expect(byCategory.body.events[0].eventCode).toBe('MB-201');
  });
});
