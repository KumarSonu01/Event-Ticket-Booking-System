import type { Request, Response } from 'express';
import { asyncHandler } from '../../common/middleware/error-handler';
import { ADMIN_COOKIE_NAME } from '../../common/constants';
import { toPublicUser } from '../auth/auth.service';
import {
  ADMIN_COOKIE_OPTIONS,
  loginAdmin,
  logoutAdmin,
} from './admin-auth.service';

/** Handles `POST /api/admin/auth/login` and sets the httpOnly session cookie. */
export const adminLoginController = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginAdmin(req.body, { ip: req.ip ?? null });
  res.cookie(ADMIN_COOKIE_NAME, result.token, ADMIN_COOKIE_OPTIONS);
  res.status(200).json({ user: result.user });
});

/** Handles `GET /api/admin/auth/me`. */
export const adminMeController = asyncHandler(async (req: Request, res: Response) => {
  res.status(200).json(toPublicUser(req.admin!));
});

/** Handles `POST /api/admin/auth/logout`, revoking the session and clearing the cookie. */
export const adminLogoutController = asyncHandler(async (req: Request, res: Response) => {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
  });
  const raw = req.cookies?.[ADMIN_COOKIE_NAME];
  await logoutAdmin(raw, { ip: req.ip ?? null });
  res.status(204).send();
});
