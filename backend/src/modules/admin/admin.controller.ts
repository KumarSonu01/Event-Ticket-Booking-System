import type { Request, Response } from 'express';
import { asyncHandler } from '../../common/middleware/error-handler';
import { ApiError } from '../../common/errors';
import { addSeats, createEvent, deleteEvent, listAllEvents, updateEvent } from './admin.service';
import type { adminListQuerySchema } from '../events/event.schemas';
import type { z } from 'zod';

type AdminListQuery = z.infer<typeof adminListQuerySchema>;

/** Handles `POST /api/events` (admin). */
export const createEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await createEvent(req.body);
  res.status(201).json(event);
});

/** Handles `PUT /api/events/:id` (admin). */
export const updateEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await updateEvent(String(req.params.id), req.body);
  res.status(200).json(event);
});

/** Handles `DELETE /api/events/:id` (admin). */
export const deleteEventController = asyncHandler(async (req: Request, res: Response) => {
  await deleteEvent(String(req.params.id));
  res.status(204).send();
});

/** Handles `POST /api/events/:id/add-seats` (admin). */
export const addSeatsController = asyncHandler(async (req: Request, res: Response) => {
  const event = await addSeats(String(req.params.id), req.body.seats);
  res.status(200).json(event);
});

/** Handles `GET /api/admin/events` (admin). */
export const listAllEventsController = asyncHandler(async (req: Request, res: Response) => {
  const query = (req as Request & { validatedQuery?: AdminListQuery }).validatedQuery ?? {};
  const events = await listAllEvents(query);
  res.status(200).json({ events, count: events.length });
});
