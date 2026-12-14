import request from 'supertest';
import sharp from 'sharp';
import type { Express } from 'express';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { createUser, resetDatabase, tokenFor } from '../helpers/db';

let app: Express;
let jpegBytes: Buffer;
let webpBytes: Buffer;

beforeAll(async () => {
  app = createApp();
  const image = sharp({
    create: {
      width: 1,
      height: 1,
      channels: 3,
      background: { r: 12, g: 34, b: 56 },
    },
  });
  jpegBytes = await image.clone().jpeg().toBuffer();
  webpBytes = await image.clone().webp().toBuffer();
});

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('profile endpoints', () => {
  it('returns the current user profile', async () => {
    const user = await createUser({ name: 'Riya Sen', age: 27 });
    const response = await request(app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${tokenFor(user)}`);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ name: 'Riya Sen', age: 27, role: 'CUSTOMER' });
    expect(response.body.passwordHash).toBeUndefined();
  });

  it('rejects a token that points at a deleted user', async () => {
    const user = await createUser();
    const token = tokenFor(user);
    await prisma.user.delete({ where: { id: user.id } });
    const response = await request(app).get('/api/users/me').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(401);
  });

  it('updates name, age and email', async () => {
    const user = await createUser({ email: 'old@example.com' });
    const response = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ name: 'New Name', age: 33, email: 'new@example.com' });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ name: 'New Name', age: 33, email: 'new@example.com' });
  });

  it('rejects an email already used by another account', async () => {
    const user = await createUser();
    await createUser({ email: 'taken@example.com' });
    const response = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ email: 'taken@example.com' });
    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe('email');
  });

  it('validates age bounds', async () => {
    const user = await createUser();
    const response = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ age: 12 });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects admins with 403', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const response = await request(app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${tokenFor(admin)}`);
    expect(response.status).toBe(403);
  });
});

describe('POST /api/users/me/password', () => {
  it('changes the password after verifying the current one', async () => {
    const user = await createUser({ email: 'pw@example.com' });
    const response = await request(app)
      .post('/api/users/me/password')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ currentPassword: 'Password@123', newPassword: 'NewPassword@123' });
    expect(response.status).toBe(200);

    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'pw@example.com', password: 'Password@123' });
    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'pw@example.com', password: 'NewPassword@123' });
    expect(oldLogin.status).toBe(401);
    expect(newLogin.status).toBe(200);
  });

  it('rejects a wrong current password with 400', async () => {
    const user = await createUser();
    const response = await request(app)
      .post('/api/users/me/password')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ currentPassword: 'WrongPass1', newPassword: 'NewPassword@123' });
    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe('currentPassword');
  });

  it('rejects a short new password', async () => {
    const user = await createUser();
    const response = await request(app)
      .post('/api/users/me/password')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ currentPassword: 'Password@123', newPassword: 'short' });
    expect(response.status).toBe(400);
  });
});

describe('PUT /api/users/me/avatar', () => {
<<<<<<< HEAD
  async function createPngDataUrl(): Promise<string> {
    const bytes = await sharp({
      create: { width: 1, height: 1, channels: 3, background: { r: 0, g: 0, b: 0 } },
    })
      .png()
      .toBuffer();
    return `data:image/png;base64,${bytes.toString('base64')}`;
  }
=======
  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );
  const validPng = `data:image/png;base64,${pngBytes.toString('base64')}`;
>>>>>>> origin/main

  it('stores a supported image data URL', async () => {
    const user = await createUser();
    const validPng = await createPngDataUrl();
    const response = await request(app)
      .put('/api/users/me/avatar')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ dataUrl: validPng });
    expect(response.status).toBe(200);
    expect(response.body.avatarDataUrl).toBe(validPng);
  });

  it.each([
    ['jpeg', 'image/jpeg', () => jpegBytes],
    ['webp', 'image/webp', () => webpBytes],
  ])('accepts real %s bytes', async (_label, mime, bytes) => {
    const user = await createUser();
    const dataUrl = `data:${mime};base64,${bytes().toString('base64')}`;
    const response = await request(app)
      .put('/api/users/me/avatar')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ dataUrl });
    expect(response.status).toBe(200);
  });

  it('rejects bytes that do not match the declared image type', async () => {
    const user = await createUser();
    const response = await request(app)
      .put('/api/users/me/avatar')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ dataUrl: `data:image/png;base64,${Buffer.from('not really a png').toString('base64')}` });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects malformed image data even when it has a valid PNG signature', async () => {
    const user = await createUser();
    const malformedPng = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from('not a decodable PNG'),
    ]);
    const response = await request(app)
      .put('/api/users/me/avatar')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ dataUrl: `data:image/png;base64,${malformedPng.toString('base64')}` });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a PNG data URL whose bytes are actually a JPEG', async () => {
    const user = await createUser();
    const response = await request(app)
      .put('/api/users/me/avatar')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ dataUrl: `data:image/png;base64,${jpegBytes.toString('base64')}` });
    expect(response.status).toBe(400);
  });

  it.each([
    ['gif', `data:image/gif;base64,${Buffer.from('x').toString('base64')}`],
    ['not a data url', 'https://example.com/pic.png'],
    ['empty', ''],
  ])('rejects an unsupported avatar (%s)', async (_label, dataUrl) => {
    const user = await createUser();
    const response = await request(app)
      .put('/api/users/me/avatar')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ dataUrl });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects image data whose bytes do not decode as the declared format', async () => {
    const user = await createUser();
    const response = await request(app)
      .put('/api/users/me/avatar')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ dataUrl: `data:image/png;base64,${Buffer.from('not-an-image').toString('base64')}` });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects images larger than 300 KB', async () => {
    const user = await createUser();
    const tooLarge = Buffer.concat([pngBytes, Buffer.alloc(301 * 1024)]);
    const dataUrl = `data:image/png;base64,${tooLarge.toString('base64')}`;
    const response = await request(app)
      .put('/api/users/me/avatar')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ dataUrl });
    expect(response.status).toBe(400);
  });
});
