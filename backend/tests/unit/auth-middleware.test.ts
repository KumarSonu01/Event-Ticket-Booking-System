import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { requireAuth, requireRole } from '../../src/common/middleware/auth';
import { signAuthToken } from '../../src/common/utils/jwt';
import { env } from '../../src/config/env';
import { ApiError } from '../../src/common/errors';

jest.mock('../../src/db/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn().mockResolvedValue({ id: 'u1', role: 'CUSTOMER' }),
    },
  },
}));

async function run(
  middleware: (req: Request, res: Response, next: NextFunction) => void,
  req: Partial<Request>,
) {
  const next = jest.fn();
  await middleware(req as Request, {} as Response, next);
  return next;
}

function capturedError(next: jest.Mock): ApiError {
  return next.mock.calls[0][0] as ApiError;
}

describe('requireAuth', () => {
  it('rejects a request without an Authorization header', async () => {
    const next = await run(requireAuth, { headers: {} });
    expect(capturedError(next).status).toBe(401);
    expect(capturedError(next).code).toBe('UNAUTHENTICATED');
  });

  it('rejects a malformed token', async () => {
    const next = await run(requireAuth, { headers: { authorization: 'Bearer not-a-jwt' } });
    expect(capturedError(next).status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const expired = jwt.sign(
      { sub: 'u1', role: 'CUSTOMER', email: 'a@b.com', exp: Math.floor(Date.now() / 1000) - 60 },
      env.SESSION_SECRET,
    );
    const next = await run(requireAuth, { headers: { authorization: `Bearer ${expired}` } });
    expect(capturedError(next).status).toBe(401);
  });

  it('attaches claims for a valid token after rechecking the user role', async () => {
    const token = signAuthToken({ sub: 'u1', role: 'CUSTOMER', email: 'a@b.com' });
    const req: Partial<Request> = { headers: { authorization: `Bearer ${token}` } };
    const next = await run(requireAuth, req);
    expect(next).toHaveBeenCalledWith();
    expect(req.auth).toMatchObject({ sub: 'u1', role: 'CUSTOMER', email: 'a@b.com' });
  });
});

describe('requireRole', () => {
<<<<<<< HEAD
  it('allows a matching role', async () => {
    const req: Partial<Request> = { auth: { sub: 'u1', role: 'ADMIN', email: 'a@b.com' } };
    const next = await run(requireRole('ADMIN'), req);
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects a customer on an admin route with 403 and a clear message', async () => {
    const req: Partial<Request> = { auth: { sub: 'u1', role: 'CUSTOMER', email: 'a@b.com' } };
    const next = await run(requireRole('ADMIN'), req);
=======
  it('allows a matching role', () => {
    const req: Partial<Request> = { auth: { sub: 'u1', role: 'ADMIN', email: 'a@b.com', aud: 'customer' } };
    const next = run(requireRole('ADMIN'), req);
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects a customer on an admin route with 403 and a clear message', () => {
    const req: Partial<Request> = { auth: { sub: 'u1', role: 'CUSTOMER', email: 'a@b.com', aud: 'customer' } };
    const next = run(requireRole('ADMIN'), req);
>>>>>>> origin/main
    const error = capturedError(next);
    expect(error.status).toBe(403);
    expect(error.message).toMatch(/admin access/i);
  });

<<<<<<< HEAD
  it('rejects an admin on a customer route with 403 and a clear message', async () => {
    const req: Partial<Request> = { auth: { sub: 'u1', role: 'ADMIN', email: 'a@b.com' } };
    const next = await run(requireRole('CUSTOMER'), req);
=======
  it('rejects an admin on a customer route with 403 and a clear message', () => {
    const req: Partial<Request> = { auth: { sub: 'u1', role: 'ADMIN', email: 'a@b.com', aud: 'customer' } };
    const next = run(requireRole('CUSTOMER'), req);
>>>>>>> origin/main
    const error = capturedError(next);
    expect(error.status).toBe(403);
    expect(error.message).toMatch(/customer access/i);
  });

  it('rejects when no auth context exists', async () => {
    const next = await run(requireRole('ADMIN'), {});
    expect(capturedError(next).status).toBe(401);
  });
});
