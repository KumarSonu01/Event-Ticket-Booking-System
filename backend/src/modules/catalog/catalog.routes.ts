import { Router } from 'express';
import { requireAuth } from '../../common/middleware/auth';
import { validate } from '../../common/middleware/validate';
import { emptyQuerySchema } from '../../common/validation.schemas';
import { eventIdParamsSchema, searchQuerySchema } from '../events/event.schemas';
import {
  getEventController,
  listEventsController,
  searchEventsController,
} from './catalog.controller';

/**
 * Shared event browsing routes. Both roles may use them, so they only require
 * authentication (no role restriction).
 */
export const catalogRouter = Router();

catalogRouter.get('/events', requireAuth, validate(emptyQuerySchema, 'query'), listEventsController);
catalogRouter.get('/events/search', requireAuth, validate(searchQuerySchema, 'query'), searchEventsController);
catalogRouter.get(
  '/events/:id',
  requireAuth,
  validate(emptyQuerySchema, 'query'),
  validate(eventIdParamsSchema, 'params'),
  getEventController,
);
