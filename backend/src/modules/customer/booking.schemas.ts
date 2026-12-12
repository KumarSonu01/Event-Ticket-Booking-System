import { z } from 'zod';

/**
 * Booking bodies are intentionally loose at the schema layer so the service can
 * return the domain-specific `INVALID_TICKET_COUNT` code (rather than a generic
 * validation error) for non-integers and values below 1.
 */
export const bookTicketsSchema = z
  .object({
    tickets: z.unknown(),
  })
  .strict();
