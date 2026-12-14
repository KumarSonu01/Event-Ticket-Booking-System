import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import type { Role } from '@prisma/client';

/** Claims embedded in a Stage Pass access token. */
export interface AuthTokenPayload {
  sub: string;
  role: Role;
  email: string;
  aud?: 'customer' | 'admin';
  jti?: string;
}

/** Signs a JWT for the given user identity. */
export function signAuthToken(payload: AuthTokenPayload): string {
  const audience = payload.aud ?? (payload.role === 'ADMIN' ? 'admin' : 'customer');
  const options: SignOptions = {
    audience,
    expiresIn: audience === 'admin' ? '15m' : (env.JWT_EXPIRES_IN as SignOptions['expiresIn']),
    ...(payload.jti ? { jwtid: payload.jti } : {}),
  };
  return jwt.sign({ ...payload, aud: audience }, env.JWT_SECRET, options);
}

/**
 * Verifies a JWT and returns its claims.
 *
 * @throws JsonWebTokenError / TokenExpiredError when the token is invalid.
 */
export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET, { audience: ['customer', 'admin'] });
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
    throw new jwt.JsonWebTokenError('Malformed token payload.');
  }
  return {
    sub,
    role,
    email,
    aud,
    ...(typeof jti === 'string' ? { jti } : {}),
  };
}
