import { Router } from 'express';
import { requireAdminSession, requireCsrfHeader } from '../../common/middleware/auth';
import { validate } from '../../common/middleware/validate';
<<<<<<< HEAD
import { emptyBodySchema, emptyQuerySchema } from '../../common/validation.schemas';
=======
import { idParamSchema } from '../../common/schemas';
>>>>>>> origin/main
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

<<<<<<< HEAD
const adminOnly = [requireAdminSession] as const;
=======
/** Cookie session plus anti-CSRF header for every mutating admin route. */
const adminOnly = [requireAdminSession, requireCsrfHeader] as const;
>>>>>>> origin/main

/**
 * Admin-only event management routes. Every route requires an unrevoked
 * `sp_admin` cookie whose user still exists and has role ADMIN.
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
  requireAdminSession,
  validate(adminListQuerySchema, 'query'),
  listAllEventsController,
);
<<<<<<< HEAD
=======
adminRouter.post('/events', ...adminOnly, validate(createEventSchema), createEventController);
adminRouter.put(
  '/events/:id',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  validate(updateEventSchema),
  updateEventController,
);
adminRouter.delete(
  '/events/:id',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  deleteEventController,
);
>>>>>>> origin/main
adminRouter.post(
  '/admin/events',
  ...adminOnly,
<<<<<<< HEAD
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
=======
  validate(idParamSchema, 'params'),
>>>>>>> origin/main
  validate(addSeatsSchema),
  addSeatsController,
);
