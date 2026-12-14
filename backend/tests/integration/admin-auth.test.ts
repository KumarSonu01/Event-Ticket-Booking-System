import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import type { Express } from 'express';
import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { prisma } from '../../src/db/prisma';
import { ensureAdminAccount } from '../../src/modules/admin/admin-auth.service';
import {
  adminCookieFor,
  adminSessionHeaders,
  createEvent,
  createUser,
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

const ADMIN_LOGIN = '/api/admin/auth/login';
const ADMIN_SESSION = '/api/admin/auth/session';

describe('admin authentication', () => {
  it('signs in with email and password and issues an HTTP-only cookie', async () => {
    const admin = await createUser({ email: 'admin@example.com', role: 'ADMIN' });
    const response = await request(app)
      .post(ADMIN_LOGIN)
      .send({ email: 'admin@example.com', password: 'Password@123' });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeUndefined();
    expect(response.body.user).toMatchObject({ id: admin.id, role: 'ADMIN' });
    const cookie = String(response.headers['set-cookie'][0]);
    expect(cookie).toContain('sp_admin=');
    expect(cookie.toLowerCase()).toContain('httponly');
    expect(cookie.toLowerCase()).toContain('samesite=strict');
    expect(
      await prisma.adminAuditLog.count({
        where: { adminId: admin.id, action: 'LOGIN_SUCCESS' },
      }),
    ).toBe(1);
  });

  it('rejects invalid credentials with one generic 401', async () => {
    await createUser({ email: 'admin@example.com', role: 'ADMIN' });
    const wrongPassword = await request(app)
      .post(ADMIN_LOGIN)
      .send({ email: 'admin@example.com', password: 'wrong' });
    const unknownEmail = await request(app)
      .post(ADMIN_LOGIN)
      .send({ email: 'missing@example.com', password: 'wrong' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error.message).toBe(unknownEmail.body.error.message);
    expect(wrongPassword.body.error.message).toBe('Email or password is incorrect.');
  });

  it('no longer accepts a TOTP code in the login body', async () => {
    await createUser({ email: 'admin@example.com', role: 'ADMIN' });
    const response = await request(app)
      .post(ADMIN_LOGIN)
      .send({ email: 'admin@example.com', password: 'Password@123', totpCode: '123456' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('locks the email and IP pair after five failed logins', async () => {
    await createUser({ email: 'admin@example.com', role: 'ADMIN' });
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app)
        .post(ADMIN_LOGIN)
        .send({ email: 'admin@example.com', password: 'wrong' });
      expect(response.status).toBe(401);
    }

    const locked = await request(app)
      .post(ADMIN_LOGIN)
      .send({ email: 'admin@example.com', password: 'Password@123' });
    expect(locked.status).toBe(429);
    expect(locked.body.error.code).toBe('TOO_MANY_ATTEMPTS');
    expect(await prisma.adminSession.count()).toBe(0);
  });

  it('returns 200 with the admin profile for a valid cookie and 401 without one', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const cookie = await adminCookieFor(admin);
    const session = await request(app).get(ADMIN_SESSION).set('Cookie', cookie);
    const anonymous = await request(app).get(ADMIN_SESSION);

    expect(session.status).toBe(200);
    expect(session.body.user.id).toBe(admin.id);
    expect(anonymous.status).toBe(401);
  });

  it('revokes the session on logout and rejects the cookie afterwards', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const cookie = await adminCookieFor(admin);
    const logout = await request(app)
      .post('/api/admin/auth/logout')
      .set('Cookie', cookie)
      .set('X-Requested-With', 'Stage-Pass');

    expect(logout.status).toBe(204);
    expect(String(logout.headers['set-cookie'][0])).toMatch(/sp_admin=;/);
    expect(
      await request(app).get('/api/admin/events').set('Cookie', cookie),
    ).toHaveProperty('status', 401);
  });

  it('rejects an admin session after its account is demoted', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const cookie = await adminCookieFor(admin);
    await prisma.user.update({ where: { id: admin.id }, data: { role: 'CUSTOMER' } });

    const response = await request(app).get('/api/admin/events').set('Cookie', cookie);
    expect([401, 403]).toContain(response.status);
  });

  it('rejects expired admin JWTs', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const sessionId = 'expired-session';
    await prisma.adminSession.create({
      data: { id: sessionId, adminId: admin.id, expiresAt: new Date(Date.now() - 1_000) },
    });
    const expired = jwt.sign(
      {
        sub: admin.id,
        role: 'ADMIN',
        email: admin.email,
        aud: 'admin',
        jti: sessionId,
        exp: Math.floor(Date.now() / 1000) - 1,
      },
      env.SESSION_SECRET,
    );

    const response = await request(app)
      .get('/api/admin/events')
      .set('Cookie', `sp_admin=${expired}`);
    expect(response.status).toBe(401);
  });

  it('rejects customer tokens on admin routes with 403', async () => {
    const customer = await createUser();
    const auth = { Authorization: `Bearer ${tokenFor(customer)}` };
    const responses = await Promise.all([
      request(app).get('/api/admin/events').set(auth),
      request(app).get(ADMIN_SESSION).set(auth),
      request(app).post('/api/admin/events').set(auth).send({}),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    }
  });

  it('rejects admin sessions on customer booking routes with 403', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const event = await createEvent();
    const cookie = await adminCookieFor(admin);
    const token = cookie.slice('sp_admin='.length);

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 });
    const cookieOnly = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Cookie', cookie)
      .send({ tickets: 1 });

    expect(response.status).toBe(403);
    expect(cookieOnly.status).toBe(403);
  });

  it('rejects cookie mutations without the CSRF request header', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const cookie = await adminCookieFor(admin);
    const response = await request(app)
      .post('/api/admin/events')
      .set('Cookie', cookie)
      .send({ ...eventData(), dateTime: new Date(Date.now() + 10 * 86_400_000).toISOString() });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('records an audit row for each admin event mutation', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const event = await createEvent();
    const auth = await adminSessionHeaders(admin);

    const create = await request(app)
      .post('/api/admin/events')
      .set(auth)
      .send({ ...eventData(), dateTime: new Date(Date.now() + 10 * 86_400_000).toISOString() });
    const update = await request(app)
      .put(`/api/admin/events/${event.id}`)
      .set(auth)
      .send({ name: 'Updated event' });
    const seats = await request(app)
      .post(`/api/admin/events/${event.id}/add-seats`)
      .set(auth)
      .send({ seats: 5 });
    const remove = await request(app).delete(`/api/admin/events/${event.id}`).set(auth);

    expect(create.status).toBe(201);
    expect(update.status).toBe(200);
    expect(seats.status).toBe(200);
    expect(remove.status).toBe(204);
    const rows = await prisma.adminAuditLog.findMany({ where: { adminId: admin.id } });
    expect(rows.map((row) => row.action).sort()).toEqual(
      ['EVENT_ADD_SEATS', 'EVENT_CREATE', 'EVENT_DELETE', 'EVENT_UPDATE'].sort(),
    );
  });

  it('does not allow the customer login pipeline to authenticate admins', async () => {
    await createUser({ email: 'admin@example.com', role: 'ADMIN' });
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'Password@123' });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Email or password is incorrect.');
  });
});

describe('admin provisioning', () => {
  it('creates the configured admin with bcrypt cost 12', async () => {
    const result = await ensureAdminAccount({
      email: 'Seeded.Admin@Example.com',
      password: 'LongAdminPassword@123',
    });
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'seeded.admin@example.com' } });

    expect(result.created).toBe(true);
    expect(user.role).toBe('ADMIN');
    expect(bcrypt.getRounds(user.passwordHash)).toBe(12);
    expect(await bcrypt.compare('LongAdminPassword@123', user.passwordHash)).toBe(true);
  });

  it('is safe to re-run and updates the configured password', async () => {
    const first = await ensureAdminAccount({
      email: 'admin@example.com',
      password: 'FirstAdminPassword@123',
    });
    const second = await ensureAdminAccount({
      email: 'admin@example.com',
      password: 'SecondAdminPassword@123',
    });
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(await bcrypt.compare('SecondAdminPassword@123', user.passwordHash)).toBe(true);
    expect(await prisma.user.count()).toBe(1);
  });

  it('refuses to promote a customer account', async () => {
    await createUser({ email: 'customer@example.com', role: 'CUSTOMER' });
    await expect(
      ensureAdminAccount({ email: 'customer@example.com', password: 'LongAdminPassword@123' }),
    ).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
  });
});
