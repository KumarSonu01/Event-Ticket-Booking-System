import type { Request, Response } from 'express';
import { asyncHandler } from '../../common/middleware/error-handler';
import { bookTickets, cancelBooking, listMyBookings } from './booking.service';

/** Handles `POST /api/events/:id/book`. */
export const bookTicketsController = asyncHandler(async (req: Request, res: Response) => {
  const booking = await bookTickets(req.auth!.sub, String(req.params.id), req.body.tickets);
  res.status(201).json(booking);
});

/** Handles `GET /api/bookings/me`. */
export const myBookingsController = asyncHandler(async (req: Request, res: Response) => {
  const bookings = await listMyBookings(req.auth!.sub);
  res.status(200).json({ bookings, count: bookings.length });
});

/** Handles `POST /api/bookings/:id/cancel`. */
export const cancelBookingController = asyncHandler(async (req: Request, res: Response) => {
  const booking = await cancelBooking(req.auth!.sub, String(req.params.id));
  res.status(200).json(booking);
});
