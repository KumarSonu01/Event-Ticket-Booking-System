import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import type { Role } from '@prisma/client';

/** Claims embedded in a customer access token. */
export interface AuthTokenPayload {
  sub: string;
  role: Role;
  email: string;
<<<<<<< HEAD
  aud?: 'customer' | 'admin';
  jti?: string;
}

/** Signs a JWT for the given user identity. */
export function signAuthToken(payload: AuthTokenPayload): string {
  const { aud, jti, ...claims } = payload;
  const audience = aud ?? (payload.role === 'ADMIN' ? 'admin' : 'customer');
  const options: SignOptions = {
    audience,
    expiresIn: audience === 'admin' ? '15m' : (env.SESSION_EXPIRES_IN as SignOptions['expiresIn']),
    ...(jti ? { jwtid: jti } : {}),
  };
  return jwt.sign(claims, env.SESSION_SECRET, options);
=======
  aud: 'customer';
}

/** Claims embedded in the short-lived admin session cookie. */
export interface AdminTokenPayload {
  sub: string;
  role: 'ADMIN';
  email: string;
  aud: 'admin';
  jti: string;
}

interface RawClaims {
  sub?: unknown;
  role?: unknown;
  email?: unknown;
  aud?: unknown;
  jti?: unknown;
}

/** Signs a customer JWT with `aud: "customer"`. */
export function signAuthToken(payload: { sub: string; role: Role; email: string }): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    audience: 'customer',
  };
  return jwt.sign({ sub: payload.sub, role: payload.role, email: payload.email }, env.JWT_SECRET, options);
}

/** Signs a 15-minute admin session JWT with `aud: "admin"` and a session id. */
export function signAdminToken(payload: { sub: string; email: string; jti: string }): string {
  return jwt.sign(
    { sub: payload.sub, role: 'ADMIN', email: payload.email },
    env.JWT_SECRET,
    { expiresIn: '15m', audience: 'admin', jwtid: payload.jti },
  );
>>>>>>> origin/main
}

/**
 * Verifies the signature and expiry of any Stage Pass token and returns raw
 * claims. Callers must still check the audience for their pipeline.
 *
 * @throws JsonWebTokenError / TokenExpiredError when the token is invalid.
 */
<<<<<<< HEAD
export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.SESSION_SECRET, { audience: ['customer', 'admin'] });
  if (typeof decoded === 'string') {
    throw new jwt.JsonWebTokenError('Malformed token payload.');
  }
  const { sub, role, email, aud, jti } = decoded as Record<string, unknown>;
  if (
    typeof sub !== 'string' ||
    (role !== 'CUSTOMER' && role !== 'ADMIN') ||
    typeof email !== 'string' ||
    (aud !== 'customer' && aud !== 'admin') ||
    (aud === 'customer' && role !== 'CUSTOMER') ||
    (aud === 'admin' && role !== 'ADMIN') ||
    (jti !== undefined && typeof jti !== 'string')
  ) {
=======
export function verifyToken(token: string): Omit<AuthTokenPayload, 'aud'> & { aud?: string; jti?: string } {
  const decoded = jwt.verify(token, env.JWT_SECRET) as RawClaims;
  if (typeof decoded !== 'object' || decoded === null) {
    throw new jwt.JsonWebTokenError('Malformed token payload.');
  }
  const { sub, role, email, aud, jti } = decoded;
  if (typeof sub !== 'string' || typeof role !== 'string' || typeof email !== 'string') {
>>>>>>> origin/main
    throw new jwt.JsonWebTokenError('Malformed token payload.');
  }
  return {
    sub,
<<<<<<< HEAD
    role,
    email,
    aud,
    ...(typeof jti === 'string' ? { jti } : {}),
  };
=======
    role: role as Role,
    email,
    ...(typeof aud === 'string' ? { aud } : {}),
    ...(typeof jti === 'string' ? { jti } : {}),
  };
}

/**
 * Verifies an admin session token, including `aud: "admin"` and a session id.
 *
 * @throws JsonWebTokenError when the audience or claims are wrong.
 */
export function verifyAdminToken(token: string): AdminTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET, { audience: 'admin' }) as RawClaims;
  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    typeof decoded.email !== 'string' ||
    decoded.role !== 'ADMIN' ||
    typeof decoded.jti !== 'string'
  ) {
    throw new jwt.JsonWebTokenError('Malformed admin token payload.');
  }
  return {
    sub: decoded.sub,
    role: 'ADMIN',
    email: decoded.email,
    aud: 'admin',
    jti: decoded.jti,
  };
>>>>>>> origin/main
}
