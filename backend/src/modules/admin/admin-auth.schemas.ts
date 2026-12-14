import { z } from 'zod';

/** Schema for the dedicated administrator login endpoint. */
export const adminLoginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
    password: z.string().min(1, 'Password is required.'),
  })
  .strict();

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

/** Schema used by the `seed:admin` script. */
export const adminProvisionSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
    password: z.string().min(12, 'Admin passwords must be at least 12 characters.'),
  })
  .strict();

export type AdminProvisionInput = z.infer<typeof adminProvisionSchema>;
