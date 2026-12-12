import { z } from 'zod';
import { MAX_AGE, MIN_AGE } from '../../common/constants';

const email = z.string().trim().toLowerCase().email('Enter a valid email address.');
const password = z.string().min(8, 'Password must be at least 8 characters.');

/** Schema for `POST /api/auth/register`. Unknown keys (including `role`) are rejected. */
export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
    email,
    password,
    age: z
      .number()
      .int('Age must be a whole number.')
      .min(MIN_AGE, `Age must be at least ${MIN_AGE}.`)
      .max(MAX_AGE, `Age must be at most ${MAX_AGE}.`)
      .optional(),
  })
  .strict();

/** Schema for `POST /api/auth/login`. */
export const loginSchema = z
  .object({
    email,
    password: z.string().min(1, 'Password is required.'),
    accessCode: z.string().optional(),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
