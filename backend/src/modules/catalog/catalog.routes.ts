import { Router } from 'express';
import { requireAuth } from '../../common/middleware/auth';
import { validate } from '../../common/middleware/validate';
<<<<<<< HEAD
import { emptyQuerySchema } from '../../common/validation.schemas';
import { eventIdParamsSchema, searchQuerySchema } from '../events/event.schemas';
=======
import { idParamSchema } from '../../common/schemas';
import { searchQuerySchema, listEventsQuerySchema } from '../events/event.schemas';
>>>>>>> origin/main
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

<<<<<<< HEAD
catalogRouter.get('/events', requireAuth, validate(emptyQuerySchema, 'query'), listEventsController);
=======
catalogRouter.get(
  '/events',
  requireAuth,
  validate(listEventsQuerySchema, 'query'),
  listEventsController,
);
>>>>>>> origin/main
catalogRouter.get('/events/search', requireAuth, validate(searchQuerySchema, 'query'), searchEventsController);
catalogRouter.get(
  '/events/:id',
  requireAuth,
<<<<<<< HEAD
  validate(emptyQuerySchema, 'query'),
  validate(eventIdParamsSchema, 'params'),
=======
  validate(idParamSchema, 'params'),
>>>>>>> origin/main
  getEventController,
);
