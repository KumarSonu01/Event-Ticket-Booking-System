import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { Role, User } from '@prisma/client';
import { ApiError } from '../errors';
import { prisma } from '../../db/prisma';
<<<<<<< HEAD
import { verifyAuthToken, type AuthTokenPayload } from '../utils/jwt';
=======
import {
  ADMIN_COOKIE_NAME,
  CSRF_HEADER,
  CSRF_HEADER_VALUE,
} from '../constants';
import { verifyAdminToken, verifyToken, type AuthTokenPayload } from '../utils/jwt';
>>>>>>> origin/main

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthTokenPayload;
      admin?: User;
      adminSessionId?: string;
    }
  }
}

<<<<<<< HEAD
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
=======
/** Extracts a bearer token, if the request has one. */
function bearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

/**
 * Express middleware that requires a customer `Authorization: Bearer <token>`
 * and attaches the decoded claims to `req.auth`.
 *
 * Admin tokens (`aud: "admin"`) are rejected with `403` so the two pipelines
 * can never be crossed.
 */
export const requireAuth: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  const token = bearerToken(req);
  if (!token) {
    next(ApiError.unauthenticated('Authentication token is missing.'));
    return;
  }

  let claims;
  try {
    claims = verifyToken(token);
  } catch {
    next(ApiError.unauthenticated('Authentication token is invalid or has expired.'));
    return;
  }

  if (claims.aud !== 'customer') {
    if (claims.role === 'ADMIN') {
      next(ApiError.forbidden('Admin sessions cannot be used on customer routes.'));
      return;
    }
    next(ApiError.unauthenticated('Authentication token is invalid or has expired.'));
    return;
  }

  req.auth = {
    sub: claims.sub,
    role: claims.role,
    email: claims.email,
    aud: 'customer',
  };
>>>>>>> origin/main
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

/** Loads the admin user and session behind an `sp_admin` cookie. */
async function resolveAdmin(req: Request): Promise<{ user: User; sessionId: string }> {
  const cookie = req.cookies?.[ADMIN_COOKIE_NAME] as unknown;
  if (typeof cookie !== 'string' || !cookie) {
    const legacy = bearerToken(req);
    if (legacy) {
      try {
        const claims = verifyToken(legacy);
        if (claims.aud === 'customer' || claims.role === 'ADMIN') {
          throw ApiError.forbidden('Admin access is required for this action.');
        }
      } catch (error) {
        if (error instanceof ApiError) throw error;
      }
    }
    throw ApiError.unauthenticated('Admin session is missing.');
  }

  let claims;
  try {
    claims = verifyAdminToken(cookie);
  } catch {
    throw ApiError.unauthenticated('Admin session is invalid or has expired.');
  }

  const session = await prisma.adminSession.findUnique({ where: { id: claims.jti } });
  if (
    !session ||
    session.adminId !== claims.sub ||
    session.revokedAt !== null ||
    session.expiresAt.getTime() <= Date.now()
  ) {
    throw ApiError.unauthenticated('Admin session is invalid or has expired.');
  }

  const user = await prisma.user.findUnique({ where: { id: claims.sub } });
  if (!user) {
    throw ApiError.unauthenticated('Admin session is invalid or has expired.');
  }
  if (user.role !== 'ADMIN') {
    throw ApiError.forbidden('Admin access is required for this action.');
  }

  return { user, sessionId: claims.jti };
}

/**
 * Requires a valid, unrevoked admin cookie session. On every request the user
 * is re-read from the database, so deleting or demoting an admin takes effect
 * immediately.
 */
export const requireAdminSession: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  resolveAdmin(req)
    .then(({ user, sessionId }) => {
      req.admin = user;
      req.adminSessionId = sessionId;
      next();
    })
    .catch(next);
};

/**
 * Rejects cookie-authenticated state-changing requests that do not carry the
 * `X-Requested-With: XMLHttpRequest` header. Browsers cannot add it to a
 * cross-site HTML form post, so it acts as a CSRF gate.
 */
export const requireCsrfHeader: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  const mutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase());
  if (mutating && req.get(CSRF_HEADER) !== CSRF_HEADER_VALUE) {
    next(new ApiError(403, 'CSRF_FAILED', 'The anti-CSRF header is missing or invalid.'));
    return;
  }
  next();
};
