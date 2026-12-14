import { Router } from 'express';
import { requireAuth, requireRole } from '../../common/middleware/auth';
import { validate } from '../../common/middleware/validate';
import { emptyQuerySchema } from '../../common/validation.schemas';
import {
  changePasswordController,
  getProfileController,
  updateAvatarController,
  updateProfileController,
} from './users.controller';
import { avatarSchema, changePasswordSchema, updateProfileSchema } from './users.schemas';

const customerOnly = [requireAuth, requireRole('CUSTOMER')] as const;

/** Customer-only profile routes. */
export const usersRouter = Router();

usersRouter.get(
  '/users/me',
  ...customerOnly,
  validate(emptyQuerySchema, 'query'),
  getProfileController,
);
usersRouter.patch(
  '/users/me',
  ...customerOnly,
  validate(emptyQuerySchema, 'query'),
  validate(updateProfileSchema),
  updateProfileController,
);
usersRouter.post(
  '/users/me/password',
  ...customerOnly,
  validate(emptyQuerySchema, 'query'),
  validate(changePasswordSchema),
  changePasswordController,
);
usersRouter.put(
  '/users/me/avatar',
  ...customerOnly,
  validate(emptyQuerySchema, 'query'),
  validate(avatarSchema),
  updateAvatarController,
);
