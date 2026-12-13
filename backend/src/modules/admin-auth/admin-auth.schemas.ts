import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Enter a valid email address.');

/**
 * Schema for `POST /api/admin/auth/login`. The TOTP code is optional at the
 * schema level so a missing code is a generic authentication failure (`401`),
 * never a hint that a field was expected.
 */
export const adminLoginSchema = z
  .object({
    email,
    password: z.string().min(1, 'Password is required.'),
    totpCode: z.string().trim().max(10).optional(),
  })
  .strict();

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
