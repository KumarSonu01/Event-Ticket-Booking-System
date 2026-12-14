import request from 'supertest';
import jwt from 'jsonwebtoken';
import { authenticator } from 'otplib';
import type { Express } from 'express';
import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { encryptTotpSecret } from '../../src/common/utils/totp';
import { prisma } from '../../src/db/prisma';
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

describe('admin authentication boundary', () => {
  it('uses a dedicated login and issues a secure HTTP-only admin cookie', async () => {
    const admin = await createUser({ email: 'admin@example.com', role: 'ADMIN' });
    const secret = authenticator.generateSecret();
    await prisma.user.update({
      where: { id: admin.id },
      data: { encryptedTotpSecret: encryptTotpSecret(secret) },
    });
    const response = await request(app)
      .post('/api/admin/auth/login')
      .send({
        email: 'admin@example.com',
        password: 'Password@123',
        totpCode: authenticator.generate(secret),
      });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeUndefined();
    expect(response.body.user.role).toBe('ADMIN');
    expect(response.headers['set-cookie'][0]).toMatch(
      /sp_admin=.*; Path=\/api; Expires=.*; HttpOnly; Secure; SameSite=Strict/i,
    );
    expect(response.body.user.encryptedTotpSecret).toBeUndefined();
    expect(
      await prisma.adminAuditLog.count({
        where: { adminId: admin.id, action: 'LOGIN_SUCCESS' },
      }),
    ).toBe(1);
  });

  it('rejects invalid or missing TOTP with a generic 401', async () => {
    const admin = await createUser({ email: 'admin@example.com', role: 'ADMIN' });
    const secret = authenticator.generateSecret();
    await prisma.user.update({
      where: { id: admin.id },
      data: { encryptedTotpSecret: encryptTotpSecret(secret) },
    });
    const validCode = authenticator.generate(secret);
    const invalidCode = String((Number(validCode) + 1) % 1_000_000).padStart(6, '0');
    const wrong = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: admin.email, password: 'Password@123', totpCode: invalidCode });
    const missing = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: admin.email, password: 'Password@123' });

    expect(wrong.status).toBe(401);
    expect(missing.status).toBe(401);
    expect(wrong.body.error.message).toBe('Email, password or authenticator code is incorrect.');
    expect(missing.body.error.message).toBe(wrong.body.error.message);
    expect(
      await prisma.adminAuditLog.count({
        where: { adminId: admin.id, action: 'LOGIN_FAILED' },
      }),
    ).toBe(2);
  });

  it('locks the email and IP pair after five failed admin logins', async () => {
    const admin = await createUser({ email: 'admin@example.com', role: 'ADMIN' });
    const secret = authenticator.generateSecret();
    await prisma.user.update({
      where: { id: admin.id },
      data: { encryptedTotpSecret: encryptTotpSecret(secret) },
    });
    const validCode = authenticator.generate(secret);
    const invalidCode = String((Number(validCode) + 1) % 1_000_000).padStart(6, '0');

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app)
        .post('/api/admin/auth/login')
        .send({ email: admin.email, password: 'Password@123', totpCode: invalidCode });
      expect(response.status).toBe(401);
    }

    const lockedAttempt = await prisma.loginAttempt.findFirst();
    expect(lockedAttempt?.failures).toBe(5);
    expect(lockedAttempt?.lockedUntil?.getTime()).toBeGreaterThan(Date.now());
  });

  it('requires an admin cookie, revokes it on logout, and rejects it afterwards', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const eventId = '00000000-0000-0000-0000-000000000001';
    const unauthenticated = await Promise.all([
      request(app).get('/api/admin/events'),
      request(app).get('/api/admin/auth/session'),
      request(app).post('/api/events').send({}),
      request(app).put(`/api/events/${eventId}`).send({}),
      request(app).delete(`/api/events/${eventId}`),
      request(app).post(`/api/events/${eventId}/add-seats`).send({}),
    ]);
    expect(unauthenticated.map((response) => response.status)).toEqual([
      401, 401, 401, 401, 401, 401,
    ]);

    const cookie = await adminCookieFor(admin);
    const session = await request(app).get('/api/admin/auth/session').set('Cookie', cookie);
    expect(session.status).toBe(200);
    expect(session.body.user.id).toBe(admin.id);

    const logout = await request(app)
      .post('/api/admin/auth/logout')
      .set('Cookie', cookie)
      .set('X-Requested-With', 'StagePass');
    expect(logout.status).toBe(204);
    expect(logout.headers['set-cookie'][0]).toMatch(/sp_admin=;/);
    expect(
      await prisma.adminAuditLog.count({ where: { adminId: admin.id, action: 'LOGOUT' } }),
    ).toBe(1);

    const rejected = await request(app).get('/api/admin/events').set('Cookie', cookie);
    expect(rejected.status).toBe(401);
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
      env.JWT_SECRET,
    );

    const response = await request(app)
      .get('/api/admin/events')
      .set('Cookie', `sp_admin=${expired}`);
    expect(response.status).toBe(401);
  });

  it('rejects admin JWTs on customer booking routes', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const customer = await createUser();
    const event = await createEvent();
    const cookie = await adminCookieFor(admin);
    const token = cookie.slice('sp_admin='.length);

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 });
    const cookieOnlyResponse = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Cookie', cookie)
      .send({ tickets: 1 });
    expect(response.status).toBe(403);
    expect(cookieOnlyResponse.status).toBe(403);
    expect(await prisma.booking.count({ where: { userId: customer.id } })).toBe(0);
  });

  it('rejects a customer JWT from admin session and logout endpoints', async () => {
    const customer = await createUser();
    const authorization = `Bearer ${tokenFor(customer)}`;
    const session = await request(app)
      .get('/api/admin/auth/session')
      .set('Authorization', authorization);
    const logout = await request(app)
      .post('/api/admin/auth/logout')
      .set('Authorization', authorization)
      .set('X-Requested-With', 'StagePass');

    expect(session.status).toBe(403);
    expect(logout.status).toBe(403);
  });

  it('rejects cookie mutations without the CSRF request header', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const cookie = await adminCookieFor(admin);
    const response = await request(app)
      .post('/api/events')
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
      .post('/api/events')
      .set(auth)
      .send({ ...eventData(), dateTime: new Date(Date.now() + 10 * 86_400_000).toISOString() });
    const update = await request(app)
      .put(`/api/events/${event.id}`)
      .set(auth)
      .send({ name: 'Updated event' });
    const seats = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(auth)
      .send({ seats: 5 });
    const remove = await request(app).delete(`/api/events/${event.id}`).set(auth);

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
      .send({
        email: 'admin@example.com',
        password: 'Password@123',
      });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Email or password is incorrect.');
    expect(response.body.token).toBeUndefined();
  });

  it('uses the same generic failed-login message for admin accounts and unknown emails', async () => {
    await createUser({ email: 'known-admin@example.com', role: 'ADMIN' });
    const known = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: 'known-admin@example.com', password: 'wrong', totpCode: '000000' });
    const unknown = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: 'unknown@example.com', password: 'wrong', totpCode: '000000' });
    expect(known.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(known.body.error.message).toBe(unknown.body.error.message);
  });
});
