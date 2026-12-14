import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { Role } from '@prisma/client';
import { ApiError } from '../errors';
import { prisma } from '../../db/prisma';
import { verifyAuthToken, type AuthTokenPayload } from '../utils/jwt';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthTokenPayload;
    }
  }
}

function cookieValue(req: Request, name: string): string | undefined {
  const cookies = req.headers.cookie?.split(';') ?? [];
  const entry = cookies.find((cookie) => cookie.trim().startsWith(`${name}=`));
  return entry?.trim().slice(name.length + 1);
}

function unauthorized(next: NextFunction): void {
  next(ApiError.unauthenticated('Authentication token is missing or invalid.'));
}

/**
 * Requires a customer-audience bearer token and revalidates the account role.
 */
export const requireAuth: RequestHandler = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    const adminCookie = cookieValue(req, 'sp_admin');
    if (adminCookie) {
      try {
        const claims = verifyAuthToken(adminCookie);
        if (claims.aud === 'admin') {
          next(ApiError.forbidden('Customer access is required for this action.'));
          return;
        }
      } catch {
        unauthorized(next);
        return;
      }
    }
    unauthorized(next);
    return;
  }

  let claims: AuthTokenPayload;
  try {
    claims = verifyAuthToken(header.slice('Bearer '.length).trim());
  } catch {
    unauthorized(next);
    return;
  }

  if (claims.aud === 'admin' || claims.role !== 'CUSTOMER') {
    next(ApiError.forbidden('Customer access is required for this action.'));
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: claims.sub },
    select: { id: true, role: true },
  });
  if (!user) {
    unauthorized(next);
    return;
  }
  if (user.role !== 'CUSTOMER' || claims.role !== user.role) {
    next(ApiError.forbidden('Customer access is required for this action.'));
    return;
  }

  req.auth = claims;
  next();
};

/**
 * Requires a valid, unrevoked admin cookie session and revalidates its owner.
 */
export const requireAdminSession: RequestHandler = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const token = cookieValue(req, 'sp_admin');
  if (!token) {
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      try {
        const claims = verifyAuthToken(header.slice('Bearer '.length).trim());
        if (claims.aud === 'customer') {
          next(ApiError.forbidden('Admin access is required for this action.'));
          return;
        }
      } catch {
        unauthorized(next);
        return;
      }
    }
    unauthorized(next);
    return;
  }

  let claims: AuthTokenPayload;
  try {
    claims = verifyAuthToken(token);
  } catch {
    unauthorized(next);
    return;
  }

  if (claims.aud !== 'admin' || claims.role !== 'ADMIN' || !claims.jti) {
    next(ApiError.forbidden('Admin access is required for this action.'));
    return;
  }

  const [user, session] = await prisma.$transaction([
    prisma.user.findUnique({ where: { id: claims.sub }, select: { id: true, role: true } }),
    prisma.adminSession.findUnique({ where: { id: claims.jti } }),
  ]);
  if (
    !user ||
    user.role !== 'ADMIN' ||
    !session ||
    session.adminId !== user.id ||
    session.revokedAt !== null ||
    session.expiresAt.getTime() <= Date.now()
  ) {
    unauthorized(next);
    return;
  }

  req.auth = claims;
  next();
};

/** Requires the custom request header on cookie-authenticated mutations. */
export const requireCsrfHeader: RequestHandler = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  if (req.get('X-Requested-With') !== 'Stage-Pass') {
    next(ApiError.forbidden('A valid request verification header is required.'));
    return;
  }
  next();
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
