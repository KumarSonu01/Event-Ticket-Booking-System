import request from 'supertest';
import jwt from 'jsonwebtoken';
import type { Express } from 'express';
import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { prisma } from '../../src/db/prisma';
import { createUser, resetDatabase } from '../helpers/db';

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

describe('POST /api/auth/register', () => {
  it('registers a CUSTOMER and never returns the password hash', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Riya Sen',
      email: 'Riya@Example.com',
      password: 'Password@123',
      age: 27,
    });

    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({
      name: 'Riya Sen',
      email: 'riya@example.com',
      role: 'CUSTOMER',
      age: 27,
    });
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  it('creates the user with role CUSTOMER even when no role is supplied', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Riya Sen', email: 'riya@example.com', password: 'Password@123' });
    const user = await prisma.user.findUnique({ where: { email: 'riya@example.com' } });
    expect(user?.role).toBe('CUSTOMER');
    expect(user?.age).toBeNull();
  });

  it.each([
    ['role field is rejected', { name: 'A B', email: 'a@b.com', password: 'Password@123', role: 'ADMIN' }],
    ['short password', { name: 'A B', email: 'a@b.com', password: 'short' }],
    ['invalid email', { name: 'A B', email: 'nope', password: 'Password@123' }],
    ['age below 13', { name: 'A B', email: 'a@b.com', password: 'Password@123', age: 12 }],
    ['age above 120', { name: 'A B', email: 'a@b.com', password: 'Password@123', age: 121 }],
    ['missing name', { email: 'a@b.com', password: 'Password@123' }],
  ])('rejects invalid registration (%s) with 400', async (_label, payload) => {
    const response = await request(app).post('/api/auth/register').send(payload);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(response.body.error.details)).toBe(true);
  });

  it('rejects a duplicate email with 400 VALIDATION_ERROR', async () => {
    await createUser({ email: 'taken@example.com' });
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A B', email: 'taken@example.com', password: 'Password@123' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details[0].field).toBe('email');
  });

  it('rejects malformed JSON with 400 VALIDATION_ERROR instead of a 500', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name": "Broken"');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('POST /api/auth/login', () => {
  it('logs a customer in and returns their role', async () => {
    await createUser({ email: 'customer@example.com' });
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer@example.com', password: 'Password@123' });
    expect(response.status).toBe(200);
    expect(response.body.user.role).toBe('CUSTOMER');
  });

  it('returns the same 401 message for a wrong password and an unknown email', async () => {
    await createUser({ email: 'known@example.com' });
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'known@example.com', password: 'WrongPass1' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'missing@example.com', password: 'Password@123' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error.message).toBe('Email or password is incorrect.');
    expect(unknownEmail.body.error.message).toBe(wrongPassword.body.error.message);
  });

<<<<<<< HEAD
  it('locks customer login attempts after five failures for the same email and IP', async () => {
    const user = await createUser({ email: 'rate-limited@example.com' });
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: user.email, password: 'WrongPassword!' });
      expect(response.status).toBe(401);
      expect(response.body.error.message).toBe('Email or password is incorrect.');
    }

    const lockedAttempt = await prisma.loginAttempt.findFirst();
    expect(lockedAttempt?.failures).toBe(5);
    expect(lockedAttempt?.lockedUntil?.getTime()).toBeGreaterThan(Date.now());
  });

  it('does not authenticate administrators through the customer login pipeline', async () => {
=======
  it('never authenticates admins through the customer pipeline', async () => {
>>>>>>> origin/main
    await createUser({ email: 'admin@example.com', role: 'ADMIN' });
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'Password@123' });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Email or password is incorrect.');
<<<<<<< HEAD
    expect(response.body.token).toBeUndefined();
=======
  });

  it('rejects a legacy accessCode field outright', async () => {
    await createUser({ email: 'customer2@example.com' });
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer2@example.com', password: 'Password@123', accessCode: 'anything' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
>>>>>>> origin/main
  });
});

describe('protected routes', () => {
  it('rejects a request without a token', async () => {
    const response = await request(app).get('/api/events');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('rejects a malformed token', async () => {
    const response = await request(app).get('/api/events').set('Authorization', 'Bearer nope');
    expect(response.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const user = await createUser();
    const expired = jwt.sign(
      { sub: user.id, role: user.role, email: user.email, exp: Math.floor(Date.now() / 1000) - 10 },
      env.SESSION_SECRET,
    );
    const response = await request(app).get('/api/events').set('Authorization', `Bearer ${expired}`);
    expect(response.status).toBe(401);
  });
});
