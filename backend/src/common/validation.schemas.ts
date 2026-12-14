import { z } from 'zod';

/** Strict schema for routes that do not accept query parameters. */
export const emptyQuerySchema = z.object({}).strict();

/** Strict schema for routes that do not accept a request body. */
export const emptyBodySchema = z.object({}).strict().optional();

/** UUID path schema used by booking endpoints. */
export const bookingIdParamsSchema = z.object({ id: z.string().uuid() }).strict();
