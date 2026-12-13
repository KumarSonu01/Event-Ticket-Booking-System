import { Router } from 'express';
import { requireAdminSession, requireCsrfHeader } from '../../common/middleware/auth';
import { validate } from '../../common/middleware/validate';
import { idParamSchema } from '../../common/schemas';
import {
  addSeatsSchema,
  adminListQuerySchema,
  createEventSchema,
  updateEventSchema,
} from '../events/event.schemas';
import {
  addSeatsController,
  createEventController,
  deleteEventController,
  listAllEventsController,
  updateEventController,
} from './admin.controller';

/** Cookie session plus anti-CSRF header for every mutating admin route. */
const adminOnly = [requireAdminSession, requireCsrfHeader] as const;

/**
 * Admin-only event management routes. Every route requires an unrevoked
 * `sp_admin` cookie whose user still exists and has role ADMIN.
 */
export const adminRouter = Router();

adminRouter.get(
  '/admin/events',
  requireAdminSession,
  validate(adminListQuerySchema, 'query'),
  listAllEventsController,
);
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
adminRouter.post(
  '/events/:id/add-seats',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  validate(addSeatsSchema),
  addSeatsController,
);
