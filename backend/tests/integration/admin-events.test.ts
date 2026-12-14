import request from 'supertest';
import sharp from 'sharp';
import type { Express } from 'express';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import {
  adminSessionHeaders,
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

async function pngDataUrl(): Promise<string> {
  const bytes = await sharp({
    create: { width: 1, height: 1, channels: 3, background: { r: 0, g: 0, b: 0 } },
  })
    .png()
    .toBuffer();
  return `data:image/png;base64,${bytes.toString('base64')}`;
}

function futureIso(days = 10): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    eventCode: 'SP-NEW',
    name: 'New Event',
    headliner: 'The Headliner',
    venue: 'Grand Theatre',
    description: 'A brand new show.',
    category: 'CONCERT',
    layout: 'SEATED',
    dateTime: futureIso(),
    priceCents: 50_000,
    seatsAvailable: 100,
    status: 'DRAFT',
    ...overrides,
  };
}

describe('admin event management', () => {
  it('creates a draft event with description, image and status', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const imageDataUrl = await pngDataUrl();
    const response = await request(app)
      .post('/api/admin/events')
      .set(await adminSessionHeaders(admin))
      .send(eventPayload({ imageDataUrl }));

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      eventCode: 'SP-NEW',
      name: 'New Event',
      description: 'A brand new show.',
      imageDataUrl,
      status: 'DRAFT',
    });
    expect(await prisma.event.count()).toBe(1);
  });

  it('lists drafts, published and cancelled events with status and date filters', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const draft = await createEvent({ eventCode: 'SP-DRAFT', status: 'DRAFT' });
    const published = await createEvent({ eventCode: 'SP-PUB', status: 'PUBLISHED' });
    const cancelled = await createEvent({ eventCode: 'SP-CANCEL', status: 'CANCELLED' });
    const past = await createEvent({
      eventCode: 'SP-PAST',
      status: 'PUBLISHED',
      dateTime: new Date(Date.now() - 86_400_000),
    });
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const auth = await adminSessionHeaders(admin);

    const all = await request(app).get('/api/admin/events').set(auth);
    const drafts = await request(app).get('/api/admin/events?status=DRAFT').set(auth);
    const open = await request(app)
      .get('/api/admin/events?status=DRAFT,PUBLISHED')
      .set(auth);
    const future = await request(app).get(`/api/admin/events?dateFrom=${tomorrow}`).set(auth);
    const pastOnly = await request(app).get(`/api/admin/events?dateTo=${yesterday}`).set(auth);

    expect(all.status).toBe(200);
    expect(all.body.count).toBe(4);
    expect(drafts.body.events.map((event: { id: string }) => event.id)).toEqual([draft.id]);
    expect(open.body.events).toHaveLength(3);
    expect(open.body.events.map((event: { id: string }) => event.id)).not.toContain(cancelled.id);
    expect(future.body.events.map((event: { id: string }) => event.id)).not.toContain(past.id);
    expect(pastOnly.body.events.map((event: { id: string }) => event.id)).toContain(past.id);
    expect(
      open.body.events.map((event: { id: string }) => event.id),
    ).toEqual(expect.arrayContaining([draft.id, published.id, past.id]));
  });

  it('reads, replaces and patches a single event', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const event = await createEvent({ name: 'Before' });
    const auth = await adminSessionHeaders(admin);

    const read = await request(app).get(`/api/admin/events/${event.id}`).set(auth);
    const replaced = await request(app)
      .put(`/api/admin/events/${event.id}`)
      .set(auth)
      .send(eventPayload({ eventCode: event.eventCode, name: 'After PUT', status: 'PUBLISHED' }));
    const patched = await request(app)
      .patch(`/api/admin/events/${event.id}`)
      .set(auth)
      .send({ status: 'CANCELLED' });
    const missing = await request(app)
      .get('/api/admin/events/00000000-0000-0000-0000-000000000000')
      .set(auth);

    expect(read.status).toBe(200);
    expect(read.body.id).toBe(event.id);
    expect(replaced.status).toBe(200);
    expect(replaced.body).toMatchObject({ name: 'After PUT', status: 'PUBLISHED' });
    expect(patched.status).toBe(200);
    expect(patched.body.status).toBe('CANCELLED');
    expect(missing.status).toBe(404);
  });

  it('exposes only published, unarchived events to customers', async () => {
    const customer = await createUser();
    const draft = await createEvent({ eventCode: 'SP-D', status: 'DRAFT' });
    const published = await createEvent({ eventCode: 'SP-P', status: 'PUBLISHED' });
    const cancelled = await createEvent({ eventCode: 'SP-C', status: 'CANCELLED' });
    const archived = await createEvent({
      eventCode: 'SP-A',
      status: 'PUBLISHED',
      archivedAt: new Date(),
    });
    const auth = `Bearer ${tokenFor(customer)}`;

    const list = await request(app).get('/api/events').set('Authorization', auth);
    const search = await request(app).get('/api/events/search').set('Authorization', auth);
    const draftDetails = await request(app).get(`/api/events/${draft.id}`).set('Authorization', auth);

    expect(list.body.events.map((event: { id: string }) => event.id)).toEqual([published.id]);
    expect(search.body.events.map((event: { id: string }) => event.id)).toEqual([published.id]);
    expect(draftDetails.status).toBe(404);
    expect(
      [draft.id, published.id, cancelled.id, archived.id].filter((id) =>
        list.body.events.some((event: { id: string }) => event.id === id),
      ),
    ).toEqual([published.id]);
  });

  it('publishes, unpublishes and cancels through PATCH', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const event = await createEvent({ status: 'DRAFT' });
    const auth = await adminSessionHeaders(admin);

    const publish = await request(app)
      .patch(`/api/admin/events/${event.id}`)
      .set(auth)
      .send({ status: 'PUBLISHED' });
    const unpublish = await request(app)
      .patch(`/api/admin/events/${event.id}`)
      .set(auth)
      .send({ status: 'DRAFT' });
    const cancel = await request(app)
      .patch(`/api/admin/events/${event.id}`)
      .set(auth)
      .send({ status: 'CANCELLED' });

    expect(publish.body.status).toBe('PUBLISHED');
    expect(unpublish.body.status).toBe('DRAFT');
    expect(cancel.body.status).toBe('CANCELLED');
  });

  it('hard-deletes an event without bookings', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const event = await createEvent();
    const response = await request(app)
      .delete(`/api/admin/events/${event.id}`)
      .set(await adminSessionHeaders(admin));

    expect(response.status).toBe(204);
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toBeNull();
  });

  it('soft-deletes an event that has bookings', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const customer = await createUser();
    const event = await createEvent({ status: 'PUBLISHED' });
    const booking = await createBooking(customer.id, event.id);
    const response = await request(app)
      .delete(`/api/admin/events/${event.id}`)
      .set(await adminSessionHeaders(admin));

    expect(response.status).toBe(204);
    const saved = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(saved.archivedAt).toEqual(expect.any(Date));
    expect(saved.status).toBe('CANCELLED');
    expect(await prisma.booking.findUnique({ where: { id: booking.id } })).not.toBeNull();
    const audit = await prisma.adminAuditLog.findFirst({
      where: { adminId: admin.id, action: 'EVENT_DELETE', entityId: event.id },
    });
    expect(audit).not.toBeNull();
  });

  it('validates image type and size', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const auth = await adminSessionHeaders(admin);
    const gif = `data:image/gif;base64,${Buffer.from('x').toString('base64')}`;
    const tooLarge = `data:image/png;base64,${Buffer.alloc(301 * 1024).toString('base64')}`;
    const notAnImage = `data:image/png;base64,${Buffer.from('not-an-image').toString('base64')}`;

    for (const imageDataUrl of [gif, tooLarge, notAnImage]) {
      const response = await request(app)
        .post('/api/admin/events')
        .set(auth)
        .send(eventPayload({ eventCode: `SP-${Math.random()}`, imageDataUrl }));
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('validates status and rejects unknown fields', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const auth = await adminSessionHeaders(admin);
    const invalidStatus = await request(app)
      .post('/api/admin/events')
      .set(auth)
      .send(eventPayload({ status: 'LIVE' }));
    const unknownField = await request(app)
      .post('/api/admin/events')
      .set(auth)
      .send({ ...eventPayload(), surprise: true });

    expect(invalidStatus.status).toBe(400);
    expect(unknownField.status).toBe(400);
  });

  it('adds seats and audits the change', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const event = await createEvent({ seatsAvailable: 10 });
    const response = await request(app)
      .post(`/api/admin/events/${event.id}/add-seats`)
      .set(await adminSessionHeaders(admin))
      .send({ seats: 15 });

    expect(response.status).toBe(200);
    expect(response.body.seatsAvailable).toBe(25);
    expect(
      await prisma.adminAuditLog.count({
        where: { adminId: admin.id, action: 'EVENT_ADD_SEATS', entityId: event.id },
      }),
    ).toBe(1);
  });
});
