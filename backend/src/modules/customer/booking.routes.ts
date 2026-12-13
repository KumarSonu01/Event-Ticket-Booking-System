import { Router } from 'express';
import { requireAuth, requireRole } from '../../common/middleware/auth';
import { validate } from '../../common/middleware/validate';
import { idParamSchema } from '../../common/schemas';
import { bookTicketsSchema } from './booking.schemas';
import {
  bookTicketsController,
  cancelBookingController,
  myBookingsController,
} from './booking.controller';

const customerOnly = [requireAuth, requireRole('CUSTOMER')] as const;

/**
 * Customer-only booking routes. Every route requires an authenticated
 * CUSTOMER, so admins receive `403`.
 */
export const customerBookingRouter = Router();

customerBookingRouter.post(
  '/events/:id/book',
  ...customerOnly,
  validate(idParamSchema, 'params'),
  validate(bookTicketsSchema),
  bookTicketsController,
);
customerBookingRouter.get('/bookings/me', ...customerOnly, myBookingsController);
customerBookingRouter.post(
  '/bookings/:id/cancel',
  ...customerOnly,
  validate(idParamSchema, 'params'),
  cancelBookingController,
);
