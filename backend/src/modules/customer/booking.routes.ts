import { Router } from 'express';
import { requireAuth, requireRole } from '../../common/middleware/auth';
import { validate } from '../../common/middleware/validate';
<<<<<<< HEAD
import { bookingIdParamsSchema, emptyBodySchema, emptyQuerySchema } from '../../common/validation.schemas';
import { eventIdParamsSchema } from '../events/event.schemas';
=======
import { idParamSchema } from '../../common/schemas';
>>>>>>> origin/main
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
<<<<<<< HEAD
  validate(emptyQuerySchema, 'query'),
  validate(eventIdParamsSchema, 'params'),
  validate(bookTicketsSchema),
  bookTicketsController,
);
customerBookingRouter.get(
  '/bookings/me',
  ...customerOnly,
  validate(emptyQuerySchema, 'query'),
  myBookingsController,
);
customerBookingRouter.post(
  '/bookings/:id/cancel',
  ...customerOnly,
  validate(emptyQuerySchema, 'query'),
  validate(emptyBodySchema),
  validate(bookingIdParamsSchema, 'params'),
=======
  validate(idParamSchema, 'params'),
  validate(bookTicketsSchema),
  bookTicketsController,
);
customerBookingRouter.get('/bookings/me', ...customerOnly, myBookingsController);
customerBookingRouter.post(
  '/bookings/:id/cancel',
  ...customerOnly,
  validate(idParamSchema, 'params'),
>>>>>>> origin/main
  cancelBookingController,
);
