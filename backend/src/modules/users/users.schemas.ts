import { z } from 'zod';
import { MAX_AGE, MIN_AGE } from '../../common/constants';

/** Schema for `PATCH /api/users/me`. */
export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120).optional(),
    age: z
      .number()
      .int('Age must be a whole number.')
      .min(MIN_AGE, `Age must be at least ${MIN_AGE}.`)
      .max(MAX_AGE, `Age must be at most ${MAX_AGE}.`)
      .optional(),
    email: z.string().trim().toLowerCase().email('Enter a valid email address.').optional(),
  })
  .strict();

/** Schema for `POST /api/users/me/password`. */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters.'),
  })
  .strict();

/** Schema for `PUT /api/users/me/avatar`. */
export const avatarSchema = z
  .object({
    dataUrl: z.string().min(1, 'An image is required.'),
  })
  .strict();
