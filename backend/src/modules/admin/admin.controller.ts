import type { Request, Response } from 'express';
import type { z } from 'zod';
import { asyncHandler } from '../../common/middleware/error-handler';
<<<<<<< HEAD
import { ApiError } from '../../common/errors';
import { requestIp } from '../../common/utils/request-ip';
import {
  addSeats,
  createEvent,
  deleteEvent,
  getEvent,
  listAllEvents,
  updateEvent,
} from './admin.service';
=======
import { addSeats, createEvent, deleteEvent, listAllEvents, updateEvent } from './admin.service';
import { recordAdminAudit } from './audit.service';
>>>>>>> origin/main
import type { adminListQuerySchema } from '../events/event.schemas';

type AdminListQuery = z.infer<typeof adminListQuerySchema>;

<<<<<<< HEAD
function adminId(req: Request): string {
  if (!req.auth || req.auth.aud !== 'admin') {
    throw ApiError.unauthenticated('Admin session is invalid or has expired.');
  }
  return req.auth.sub;
}
=======
/** Handles `POST /api/events` (admin). */
export const createEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await createEvent(req.body);
  await recordAdminAudit({
    adminId: req.admin!.id,
    action: 'EVENT_CREATE',
    entityType: 'Event',
    entityId: event.id,
    ip: req.ip ?? null,
  });
  res.status(201).json(event);
});

/** Handles `PUT /api/events/:id` (admin). */
export const updateEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await updateEvent(String(req.params.id), req.body);
  await recordAdminAudit({
    adminId: req.admin!.id,
    action: 'EVENT_UPDATE',
    entityType: 'Event',
    entityId: event.id,
    ip: req.ip ?? null,
  });
  res.status(200).json(event);
});

/** Handles `DELETE /api/events/:id` (admin). */
export const deleteEventController = asyncHandler(async (req: Request, res: Response) => {
  await deleteEvent(String(req.params.id));
  await recordAdminAudit({
    adminId: req.admin!.id,
    action: 'EVENT_DELETE',
    entityType: 'Event',
    entityId: String(req.params.id),
    ip: req.ip ?? null,
  });
  res.status(204).send();
});

/** Handles `POST /api/events/:id/add-seats` (admin). */
export const addSeatsController = asyncHandler(async (req: Request, res: Response) => {
  const event = await addSeats(String(req.params.id), req.body.seats);
  await recordAdminAudit({
    adminId: req.admin!.id,
    action: 'EVENT_ADD_SEATS',
    entityType: 'Event',
    entityId: event.id,
    ip: req.ip ?? null,
  });
  res.status(200).json(event);
});
>>>>>>> origin/main

/** Handles `GET /api/admin/events` (admin). */
export const listAllEventsController = asyncHandler(async (req: Request, res: Response) => {
  const query = (req as Request & { validatedQuery?: AdminListQuery }).validatedQuery ?? {};
  const events = await listAllEvents(query);
  res.status(200).json({ events, count: events.length });
});

/** Handles `POST /api/admin/events` (admin). */
export const createEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await createEvent(req.body, adminId(req), requestIp(req));
  res.status(201).json(event);
});

/** Handles `GET /api/admin/events/:id` (admin). */
export const getEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await getEvent(String(req.params.id));
  res.status(200).json(event);
});

/** Handles `PUT /api/admin/events/:id` (admin). */
export const updateEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await updateEvent(String(req.params.id), req.body, adminId(req), requestIp(req));
  res.status(200).json(event);
});

/** Handles `PATCH /api/admin/events/:id` (admin). */
export const patchEventController = updateEventController;

/** Handles `DELETE /api/admin/events/:id` (admin). */
export const deleteEventController = asyncHandler(async (req: Request, res: Response) => {
  await deleteEvent(String(req.params.id), adminId(req), requestIp(req));
  res.status(204).send();
});

/** Handles `POST /api/admin/events/:id/add-seats` (admin). */
export const addSeatsController = asyncHandler(async (req: Request, res: Response) => {
  const event = await addSeats(String(req.params.id), req.body.seats, adminId(req), requestIp(req));
  res.status(200).json(event);
});
