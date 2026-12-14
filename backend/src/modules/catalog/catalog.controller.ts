import type { Request, Response } from 'express';
import { asyncHandler } from '../../common/middleware/error-handler';
import { ApiError } from '../../common/errors';
import {
  findEventById,
  findUpcomingEvents,
  searchUpcomingEvents,
} from '../events/event.repository';
import { searchQuerySchema, toSearchFilters } from '../events/event.schemas';
import type { z } from 'zod';

type SearchQuery = z.infer<typeof searchQuerySchema>;

/** Handles `GET /api/events` â€” upcoming events for any authenticated role. */
export const listEventsController = asyncHandler(async (_req: Request, res: Response) => {
  const events = await findUpcomingEvents();
  res.status(200).json({ events, count: events.length });
});

/** Handles `GET /api/events/search` â€” filtered upcoming events. */
export const searchEventsController = asyncHandler(async (req: Request, res: Response) => {
  const query = (req as Request & { validatedQuery?: SearchQuery }).validatedQuery;
  if (!query) {
    throw ApiError.validation('Invalid search parameters.');
  }
  const events = await searchUpcomingEvents(toSearchFilters(query));
  res.status(200).json({ events, count: events.length });
});

/** Handles `GET /api/events/:id` â€” single event details for the booking page. */
export const getEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await findEventById(String(req.params.id));
  if (!event || event.archivedAt) {
    throw ApiError.notFound('Event not found.');
  }
  res.status(200).json(event);
});
