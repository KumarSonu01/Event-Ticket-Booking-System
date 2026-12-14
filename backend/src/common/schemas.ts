import { z } from 'zod';

/** Validates UUID route parameters and rejects malformed identifiers. */
export const idParamSchema = z
  .object({
    id: z.string().uuid('Enter a valid identifier.'),
  })
  .strict();
