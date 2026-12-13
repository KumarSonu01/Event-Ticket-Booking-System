import request from 'supertest';
import bcrypt from 'bcrypt';
import { authenticator } from 'otplib';
import type { Express } from 'express';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { decryptSecret } from '../../src/common/utils/crypto';
import { createAdminAccount } from '../../src/modules/admin-auth/admin-auth.service';
import {
  adminAuthHeaders,
  adminCookieFor,
  adminTokenFor,
  createAdminWithTotp,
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

const ADMIN_LOGIN = '/api/admin/auth/login';
const ADMIN_ME = '/api/admin/auth/me';
const GENERIC_ADMIN_ERROR = 'Email, password, or verification code is incorrect.';

function loginBody(email: string, password: string, totpCode?: string) {
  return { email, password, ...(totpCode ? { totpCode } : {}) };
}

describe('POST /api/admin/auth/login (TOTP)', () => {
  it('sets an httpOnly, Secure, SameSite=Strict cookie and audits the login', async () => {
    const admin = await createAdminWithTotp();
    const response = await request(app)
      .post(ADMIN_LOGIN)
      .send(loginBody(admin.user.email, admin.password, admin.currentCode()));

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ role: 'ADMIN', email: admin.user.email });
    expect(response.body.token).toBeUndefined();
    expect(response.headers['set-cookie']).toBeDefined();

    const cookie = String(response.headers['set-cookie'][0]);
    expect(cookie).toContain('sp_admin=');
    expect(cookie.toLowerCase()).toContain('httponly');
    expect(cookie.toLowerCase()).toContain('secure');
    expect(cookie.toLowerCase()).toContain('samesite=strict');

    const audit = await prisma.adminAuditLog.findFirst({ where: { action: 'ADMIN_LOGIN' } });
    expect(audit?.adminId).toBe(admin.user.id);

    const session = await prisma.adminSession.findFirst({ where: { adminId: admin.user.id } });
    expect(session).not.toBeNull();
  });

  it('rejects a missing or wrong TOTP with a generic 401 and an audit row', async () => {
    const admin = await createAdminWithTotp();
    const missing = await request(app)
      .post(ADMIN_LOGIN)
      .send(loginBody(admin.user.email, admin.password));
    const wrong = await request(app)
      .post(ADMIN_LOGIN)
      .send(loginBody(admin.user.email, admin.password, '000000'));

    expect(missing.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(missing.body.error.message).toBe(GENERIC_ADMIN_ERROR);
    expect(wrong.body.error.message).toBe(GENERIC_ADMIN_ERROR);
    expect(await prisma.adminAuditLog.count({ where: { action: 'ADMIN_LOGIN_FAILED' } })).toBe(2);
  });

  it('never reveals whether an admin email exists', async () => {
    const admin = await createAdminWithTotp();
    const unknown = await request(app)
      .post(ADMIN_LOGIN)
      .send(loginBody('missing@example.com', admin.password, '123456'));
    const known = await request(app)
      .post(ADMIN_LOGIN)
      .send(loginBody(admin.user.email, 'WrongPassword@123', '123456'));

    expect(unknown.status).toBe(401);
    expect(known.status).toBe(401);
    expect(unknown.body.error.message).toBe(known.body.error.message);
  });

  it('does not authenticate customer accounts', async () => {
    const customer = await createUser({ email: 'customer@example.com' });
    const response = await request(app)
      .post(ADMIN_LOGIN)
      .send(loginBody(customer.email, 'Password@123', '123456'));

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe(GENERIC_ADMIN_ERROR);
  });

  it('locks an email plus IP for 15 minutes after five failures', async () => {
    const admin = await createAdminWithTotp();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app)
        .post(ADMIN_LOGIN)
        .send(loginBody(admin.user.email, admin.password, '000000'));
      expect(response.status).toBe(401);
    }

    const locked = await request(app)
      .post(ADMIN_LOGIN)
      .send(loginBody(admin.user.email, admin.password, admin.currentCode()));

    expect(locked.status).toBe(429);
    expect(locked.body.error.code).toBe('TOO_MANY_ATTEMPTS');
    expect(await prisma.adminSession.count()).toBe(0);
    expect(await prisma.adminAuditLog.count({ where: { action: 'ADMIN_LOGIN_FAILED' } })).toBe(6);
  });
});

describe('POST /api/auth/login (customer hardening)', () => {
  it('does not authenticate admin accounts', async () => {
    const admin = await createAdminWithTotp();
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.user.email, password: admin.password });

    expect(response.status).toBe(401);
  });

  it('locks after five failed password attempts', async () => {
    const customer = await createUser({ email: 'lock@example.com' });
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: customer.email, password: 'WrongPassword@123' });
      expect(response.status).toBe(401);
    }

    const locked = await request(app)
      .post('/api/auth/login')
      .send({ email: customer.email, password: 'Password@123' });

    expect(locked.status).toBe(429);
    expect(locked.body.error.code).toBe('TOO_MANY_ATTEMPTS');
  });
});

describe('admin cookie sessions', () => {
  it('returns 401 for every protected admin route without a cookie', async () => {
    const id = '00000000-0000-0000-0000-000000000000';
    const responses = await Promise.all([
      request(app).get('/api/admin/events'),
      request(app).get(ADMIN_ME),
      request(app).post('/api/events').send({}),
      request(app).put(`/api/events/${id}`).send({}),
      request(app).delete(`/api/events/${id}`),
      request(app).post(`/api/events/${id}/add-seats`).send({ seats: 1 }),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
    }
  });

  it('returns 403 when a customer JWT is presented on admin routes', async () => {
    const customer = await createUser();
    const auth = { Authorization: `Bearer ${tokenFor(customer)}` };
    const id = '00000000-0000-0000-0000-000000000000';
    const responses = await Promise.all([
      request(app).get('/api/admin/events').set(auth),
      request(app).get(ADMIN_ME).set(auth),
      request(app).post('/api/events').set(auth).send({}),
      request(app).put(`/api/events/${id}`).set(auth).send({}),
      request(app).delete(`/api/events/${id}`).set(auth),
      request(app).post(`/api/events/${id}/add-seats`).set(auth).send({ seats: 1 }),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    }
  });

  it('accepts a valid admin cookie and returns the admin profile', async () => {
    const admin = await createAdminWithTotp();
    const headers = await adminAuthHeaders(admin.user);
    const me = await request(app).get(ADMIN_ME).set(headers);
    const events = await request(app).get('/api/admin/events').set(headers);

    expect(me.status).toBe(200);
    expect(me.body).toMatchObject({ email: admin.user.email, role: 'ADMIN' });
    expect(events.status).toBe(200);
  });

  it('rejects state-changing admin requests without the CSRF header', async () => {
    const admin = await createAdminWithTotp();
    const cookie = await adminCookieFor(admin.user);
    const response = await request(app)
      .post('/api/events')
      .set('Cookie', cookie)
      .send({
        eventCode: 'SP-CSRF',
        name: 'CSRF Show',
        venue: 'Arena',
        category: 'CONCERT',
        layout: 'SEATED',
        dateTime: new Date(Date.now() + 86_400_000).toISOString(),
        priceCents: 1000,
        seatsAvailable: 10,
      });

    expect(response.status).toBe(403);
    expect(await prisma.event.count()).toBe(0);
  });

  it('rejects an admin JWT on customer booking routes with 403', async () => {
    const admin = await createAdminWithTotp();
    const event = await createEvent();
    const token = adminTokenFor(admin.user);

    const booking = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 });
    const profile = await request(app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${token}`);

    expect(booking.status).toBe(403);
    expect(profile.status).toBe(403);
  });

  it('rejects a session whose admin was deleted or demoted', async () => {
    const deletedAdmin = await createAdminWithTotp();
    const deletedCookie = await adminCookieFor(deletedAdmin.user);
    await prisma.user.delete({ where: { id: deletedAdmin.user.id } });
    const deleted = await request(app)
      .get('/api/admin/events')
      .set('Cookie', deletedCookie);

    const demotedAdmin = await createAdminWithTotp();
    const demotedCookie = await adminCookieFor(demotedAdmin.user);
    await prisma.user.update({ where: { id: demotedAdmin.user.id }, data: { role: 'CUSTOMER' } });
    const demoted = await request(app)
      .get('/api/admin/events')
      .set('Cookie', demotedCookie);

    expect([401, 403]).toContain(deleted.status);
    expect([401, 403]).toContain(demoted.status);
  });

  it('revokes the session and clears the cookie on logout', async () => {
    const admin = await createAdminWithTotp();
    const headers = await adminAuthHeaders(admin.user);
    const logout = await request(app).post('/api/admin/auth/logout').set(headers);

    expect(logout.status).toBe(204);
    const cleared = String(logout.headers['set-cookie']?.[0] ?? '');
    expect(cleared).toContain('sp_admin=;');

    const after = await request(app).get('/api/admin/events').set(headers);
    expect(after.status).toBe(401);
    const session = await prisma.adminSession.findFirst({ where: { adminId: admin.user.id } });
    expect(session?.revokedAt).not.toBeNull();
  });

  it('does not report logout success when session revocation fails', async () => {
    const admin = await createAdminWithTotp();
    const headers = await adminAuthHeaders(admin.user);
    const updateMany = jest
      .spyOn(prisma.adminSession, 'updateMany')
      .mockRejectedValueOnce(new Error('database unavailable'));
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    try {
      const response = await request(app).post('/api/admin/auth/logout').set(headers);

      expect(response.status).toBe(500);
      expect(String(response.headers['set-cookie']?.[0])).toContain('sp_admin=;');
    } finally {
      updateMany.mockRestore();
      consoleError.mockRestore();
    }
  });

  it('validates :id as a UUID', async () => {
    const admin = await createAdminWithTotp();
    const headers = await adminAuthHeaders(admin.user);
    const response = await request(app).delete('/api/events/not-a-uuid').set(headers);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('admin audit log', () => {
  it('records create, update, add-seats and delete actions', async () => {
    const admin = await createAdminWithTotp();
    const headers = await adminAuthHeaders(admin.user);

    const created = await request(app)
      .post('/api/events')
      .set(headers)
      .send({
        eventCode: 'SP-AUDIT',
        name: 'Audit Show',
        venue: 'Arena',
        category: 'CONCERT',
        layout: 'SEATED',
        dateTime: new Date(Date.now() + 86_400_000).toISOString(),
        priceCents: 5000,
        seatsAvailable: 10,
      });
    expect(created.status).toBe(201);

    const updated = await request(app)
      .put(`/api/events/${created.body.id}`)
      .set(headers)
      .send({ name: 'Audit Show Updated' });
    expect(updated.status).toBe(200);

    const seats = await request(app)
      .post(`/api/events/${created.body.id}/add-seats`)
      .set(headers)
      .send({ seats: 5 });
    expect(seats.status).toBe(200);

    const removed = await request(app)
      .delete(`/api/events/${created.body.id}`)
      .set(headers);
    expect(removed.status).toBe(204);

    const actions = await prisma.adminAuditLog.findMany({
      where: { adminId: admin.user.id },
      orderBy: { createdAt: 'asc' },
    });
    expect(actions.map((entry) => entry.action)).toEqual(
      expect.arrayContaining(['EVENT_CREATE', 'EVENT_UPDATE', 'EVENT_ADD_SEATS', 'EVENT_DELETE']),
    );
    expect(actions.every((entry) => entry.entityType === 'Event')).toBe(true);
    expect(actions.find((entry) => entry.action === 'EVENT_CREATE')?.entityId).toBe(created.body.id);
  });
});

describe('admin provisioning', () => {
  it('rejects a password shorter than 12 characters', async () => {
    await expect(
      createAdminAccount({ email: 'short@example.com', password: 'Short@123' }),
    ).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
    expect(await prisma.user.count()).toBe(0);
  });

  it('hashes with bcrypt cost 12 and stores the TOTP secret encrypted', async () => {
    const created = await createAdminAccount({
      email: 'New.Admin@Example.com',
      password: 'LongAdminPassword@123',
    });
    const user = await prisma.user.findUniqueOrThrow({ where: { id: created.user.id } });

    expect(user.email).toBe('new.admin@example.com');
    expect(user.role).toBe('ADMIN');
    expect(bcrypt.getRounds(user.passwordHash)).toBe(12);
    expect(user.totpSecret).not.toBeNull();
    expect(user.totpSecret).not.toContain(created.secret);
    expect(decryptSecret(user.totpSecret!)).toBe(created.secret);
    expect(created.otpauthUri).toContain('otpauth://totp/');
    expect(authenticator.check(authenticator.generate(created.secret), created.secret)).toBe(true);
  });

  it('refuses to replace an existing account', async () => {
    await createAdminWithTotp({ email: 'taken@example.com' });
    await expect(
      createAdminAccount({ email: 'taken@example.com', password: 'LongAdminPassword@123' }),
    ).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
  });
});

describe('HTTP hardening', () => {
  it('sets a strict Content-Security-Policy', async () => {
    const response = await request(app).get('/api/health');
    expect(String(response.headers['content-security-policy'])).toContain("default-src 'none'");
  });

  it('does not grant CORS access to unknown origins', async () => {
    const response = await request(app)
      .options('/api/admin/auth/login')
      .set('Origin', 'https://evil.example')
      .set('Access-Control-Request-Method', 'POST');

    expect(response.headers['access-control-allow-origin']).not.toBe('https://evil.example');
  });
});
