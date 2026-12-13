import type { Request, Response } from 'express';
import { asyncHandler } from '../../common/middleware/error-handler';
import { addSeats, createEvent, deleteEvent, listAllEvents, updateEvent } from './admin.service';
import { recordAdminAudit } from './audit.service';
import type { adminListQuerySchema } from '../events/event.schemas';
import type { z } from 'zod';

type AdminListQuery = z.infer<typeof adminListQuerySchema>;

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

/** Handles `GET /api/admin/events` (admin). */
export const listAllEventsController = asyncHandler(async (req: Request, res: Response) => {
  const query = (req as Request & { validatedQuery?: AdminListQuery }).validatedQuery ?? {};
  const events = await listAllEvents(query);
  res.status(200).json({ events, count: events.length });
});
