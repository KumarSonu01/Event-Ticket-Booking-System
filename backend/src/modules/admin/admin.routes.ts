import { Router } from 'express';
import { requireAdminSession, requireCsrfHeader } from '../../common/middleware/auth';
import { validate } from '../../common/middleware/validate';
import { emptyBodySchema, emptyQuerySchema } from '../../common/validation.schemas';
import {
  addSeatsSchema,
  adminListQuerySchema,
  createEventSchema,
  eventIdParamsSchema,
  updateEventSchema,
} from '../events/event.schemas';
import { adminLoginSchema } from './admin-auth.schemas';
import {
  adminLoginController,
  adminLogoutController,
  adminSessionController,
} from './admin-auth.controller';
import {
  addSeatsController,
  createEventController,
  deleteEventController,
  getEventController,
  listAllEventsController,
  patchEventController,
  updateEventController,
} from './admin.controller';

const adminOnly = [requireAdminSession] as const;

/**
 * Admin-only event management routes. Every route requires an authenticated
 * ADMIN, so customers receive `403`.
 */
export const adminRouter = Router();

adminRouter.post(
  '/admin/auth/login',
  validate(emptyQuerySchema, 'query'),
  validate(adminLoginSchema),
  adminLoginController,
);
adminRouter.get(
  '/admin/auth/session',
  ...adminOnly,
  validate(emptyQuerySchema, 'query'),
  adminSessionController,
);
adminRouter.post(
  '/admin/auth/logout',
  ...adminOnly,
  requireCsrfHeader,
  validate(emptyQuerySchema, 'query'),
  validate(emptyBodySchema),
  adminLogoutController,
);

adminRouter.get(
  '/admin/events',
  ...adminOnly,
  validate(adminListQuerySchema, 'query'),
  listAllEventsController,
);
adminRouter.post(
  '/admin/events',
  ...adminOnly,
  requireCsrfHeader,
  validate(emptyQuerySchema, 'query'),
  validate(createEventSchema),
  createEventController,
);
adminRouter.get(
  '/admin/events/:id',
  ...adminOnly,
  validate(emptyQuerySchema, 'query'),
  validate(eventIdParamsSchema, 'params'),
  getEventController,
);
adminRouter.put(
  '/admin/events/:id',
  ...adminOnly,
  requireCsrfHeader,
  validate(emptyQuerySchema, 'query'),
  validate(eventIdParamsSchema, 'params'),
  validate(updateEventSchema),
  updateEventController,
);
adminRouter.patch(
  '/admin/events/:id',
  ...adminOnly,
  requireCsrfHeader,
  validate(emptyQuerySchema, 'query'),
  validate(eventIdParamsSchema, 'params'),
  validate(updateEventSchema),
  patchEventController,
);
adminRouter.delete(
  '/admin/events/:id',
  ...adminOnly,
  requireCsrfHeader,
  validate(emptyQuerySchema, 'query'),
  validate(emptyBodySchema),
  validate(eventIdParamsSchema, 'params'),
  deleteEventController,
);
adminRouter.post(
  '/admin/events/:id/add-seats',
  ...adminOnly,
  requireCsrfHeader,
  validate(emptyQuerySchema, 'query'),
  validate(eventIdParamsSchema, 'params'),
  validate(addSeatsSchema),
  addSeatsController,
);
