import { z } from 'zod';

/** Schema for the dedicated administrator login endpoint. */
export const adminLoginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(1),
    totpCode: z.string().optional(),
  })
  .strict();

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
