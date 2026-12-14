import type { Request, Response } from 'express';
import { asyncHandler } from '../../common/middleware/error-handler';
import { ApiError } from '../../common/errors';
import { env } from '../../config/env';
import { requestIp } from '../../common/utils/request-ip';
import { getAdminSession, loginAdmin, logoutAdmin } from './admin-auth.service';

const ADMIN_COOKIE = 'sp_admin';
const isProduction = env.NODE_ENV === 'production';
const ADMIN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'strict' as const,
  path: '/api',
  maxAge: 15 * 60 * 1000,
};

/** Handles `POST /api/admin/auth/login`. */
export const adminLoginController = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginAdmin(req.body, requestIp(req));
  res.cookie(ADMIN_COOKIE, result.token, ADMIN_COOKIE_OPTIONS);
  res.status(200).json({ user: result.user });
});

/** Handles `GET /api/admin/auth/session`. */
export const adminSessionController = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth) {
    throw ApiError.unauthenticated('Admin session is invalid or has expired.');
  }
  const user = await getAdminSession(req.auth.sub);
  res.status(200).json({ user });
});

/** Handles `POST /api/admin/auth/logout`. */
export const adminLogoutController = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth?.jti) {
    throw ApiError.unauthenticated('Admin session is invalid or has expired.');
  }
  await logoutAdmin(req.auth.sub, req.auth.jti, requestIp(req));
  res.clearCookie(ADMIN_COOKIE, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    path: '/api',
  });
  res.status(204).send();
});
