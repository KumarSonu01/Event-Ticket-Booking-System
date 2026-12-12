import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import type { Role } from '@prisma/client';

/** Claims embedded in a Stage Pass access token. */
export interface AuthTokenPayload {
  sub: string;
  role: Role;
  email: string;
}

/** Signs a JWT for the given user identity. */
export function signAuthToken(payload: AuthTokenPayload): string {
  const options: SignOptions = { expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'] };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

/**
 * Verifies a JWT and returns its claims.
 *
 * @throws JsonWebTokenError / TokenExpiredError when the token is invalid.
 */
export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded === 'string') {
    throw new jwt.JsonWebTokenError('Malformed token payload.');
  }
  const { sub, role, email } = decoded as Record<string, unknown>;
  if (typeof sub !== 'string' || typeof role !== 'string' || typeof email !== 'string') {
    throw new jwt.JsonWebTokenError('Malformed token payload.');
  }
  return { sub, role: role as Role, email };
}
