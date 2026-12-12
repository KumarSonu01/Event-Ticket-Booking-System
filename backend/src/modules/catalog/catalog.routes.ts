import { Router } from 'express';
import { requireAuth } from '../../common/middleware/auth';
import { validate } from '../../common/middleware/validate';
import { searchQuerySchema } from '../events/event.schemas';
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

catalogRouter.get('/events', requireAuth, listEventsController);
catalogRouter.get('/events/search', requireAuth, validate(searchQuerySchema, 'query'), searchEventsController);
catalogRouter.get('/events/:id', requireAuth, getEventController);
