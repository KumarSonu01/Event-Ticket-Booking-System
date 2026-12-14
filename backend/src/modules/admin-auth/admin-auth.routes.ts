import { Router } from 'express';
import { requireAdminSession, requireCsrfHeader } from '../../common/middleware/auth';
import { validate } from '../../common/middleware/validate';
import {
  adminLoginController,
  adminLogoutController,
  adminMeController,
} from './admin-auth.controller';
import { adminLoginSchema } from './admin-auth.schemas';

/**
 * Dedicated admin authentication pipeline. Sign-in returns a 15-minute
 * httpOnly cookie; it never issues a bearer token.
 */
export const adminAuthRouter = Router();

adminAuthRouter.post('/admin/auth/login', validate(adminLoginSchema), adminLoginController);
adminAuthRouter.get('/admin/auth/me', requireAdminSession, adminMeController);
adminAuthRouter.post('/admin/auth/logout', requireCsrfHeader, adminLogoutController);
