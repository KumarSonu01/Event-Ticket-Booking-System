import { Router } from 'express';
import { requireAuth, requireRole } from '../../common/middleware/auth';
import { validate } from '../../common/middleware/validate';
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

const adminOnly = [requireAuth, requireRole('ADMIN')] as const;

/**
 * Admin-only event management routes. Every route requires an authenticated
 * ADMIN, so customers receive `403`.
 */
export const adminRouter = Router();

adminRouter.get(
  '/admin/events',
  ...adminOnly,
  validate(adminListQuerySchema, 'query'),
  listAllEventsController,
);
adminRouter.post('/events', ...adminOnly, validate(createEventSchema), createEventController);
adminRouter.put('/events/:id', ...adminOnly, validate(updateEventSchema), updateEventController);
adminRouter.delete('/events/:id', ...adminOnly, deleteEventController);
adminRouter.post(
  '/events/:id/add-seats',
  ...adminOnly,
  validate(addSeatsSchema),
  addSeatsController,
);
