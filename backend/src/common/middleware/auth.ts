import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { Role } from '@prisma/client';
import { ApiError } from '../errors';
import { verifyAuthToken, type AuthTokenPayload } from '../utils/jwt';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthTokenPayload;
    }
  }
}

/**
 * Express middleware that requires a valid `Authorization: Bearer <token>`
 * header and attaches the decoded claims to `req.auth`.
 */
export const requireAuth: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(ApiError.unauthenticated('Authentication token is missing.'));
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    next(ApiError.unauthenticated('Authentication token is missing.'));
    return;
  }
  try {
    req.auth = verifyAuthToken(token);
    next();
  } catch {
    next(ApiError.unauthenticated('Authentication token is invalid or has expired.'));
  }
};

/**
 * Builds middleware that authorises a single role. Must be mounted after
 * `requireAuth`.
 */
export function requireRole(role: Role): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      next(ApiError.unauthenticated('Authentication token is missing.'));
      return;
    }
    if (req.auth.role !== role) {
      const message =
        role === 'ADMIN'
          ? 'Admin access is required for this action.'
          : 'Customer access is required for this action.';
      next(ApiError.forbidden(message));
      return;
    }
    next();
  };
}
