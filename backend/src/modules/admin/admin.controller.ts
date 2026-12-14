import type { Request, Response } from 'express';
import { asyncHandler } from '../../common/middleware/error-handler';
import { ApiError } from '../../common/errors';
import {
  addSeats,
  archiveEvent,
  createEvent,
  deleteEvent,
  listAllEvents,
  updateEvent,
} from './admin.service';
import type { adminListQuerySchema } from '../events/event.schemas';
import type { z } from 'zod';
import { requestIp } from '../../common/utils/request-ip';

type AdminListQuery = z.infer<typeof adminListQuerySchema>;

function adminId(req: Request): string {
  if (!req.auth || req.auth.aud !== 'admin') {
    throw ApiError.unauthenticated('Admin session is invalid or has expired.');
  }
  return req.auth.sub;
}

/** Handles `POST /api/events` (admin). */
export const createEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await createEvent(req.body, adminId(req), requestIp(req));
  res.status(201).json(event);
});

/** Handles `PUT /api/events/:id` (admin). */
export const updateEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await updateEvent(String(req.params.id), req.body, adminId(req), requestIp(req));
  res.status(200).json(event);
});

/** Handles `DELETE /api/events/:id` (admin). */
export const deleteEventController = asyncHandler(async (req: Request, res: Response) => {
  await deleteEvent(String(req.params.id), adminId(req), requestIp(req));
  res.status(204).send();
});

/** Handles `POST /api/events/:id/add-seats` (admin). */
export const addSeatsController = asyncHandler(async (req: Request, res: Response) => {
  const event = await addSeats(String(req.params.id), req.body.seats, adminId(req), requestIp(req));
  res.status(200).json(event);
});

/** Handles `POST /api/events/:id/archive` (admin). */
export const archiveEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await archiveEvent(String(req.params.id), adminId(req), requestIp(req));
  res.status(200).json(event);
});

/** Handles `GET /api/admin/events` (admin). */
export const listAllEventsController = asyncHandler(async (req: Request, res: Response) => {
  const query = (req as Request & { validatedQuery?: AdminListQuery }).validatedQuery ?? {};
  const events = await listAllEvents(query);
  res.status(200).json({ events, count: events.length });
});
