import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
<<<<<<< HEAD
  PORT: z.coerce.number().int().positive(),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required.'),
  SESSION_SECRET: z.string().min(16, 'SESSION_SECRET must be at least 16 characters.'),
  SESSION_EXPIRES_IN: z.string().default('7d'),
  FRONTEND_URL: z.string().url('FRONTEND_URL must be a valid URL.'),
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().min(12).optional(),
=======
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  ADMIN_TOTP_ENCRYPTION_KEY: z.string().min(32, 'ADMIN_TOTP_ENCRYPTION_KEY must be at least 32 characters.'),
  TRUST_PROXY: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
>>>>>>> origin/main
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join('.') || 'environment'}: ${issue.message}`)
    .join('; ');
  throw new Error(`Invalid environment configuration: ${issues}`);
}

if (parsed.data.SESSION_SECRET.toLowerCase().includes('replace-with')) {
  throw new Error(
    'Invalid environment configuration: SESSION_SECRET must be replaced with a private value.',
  );
}

/** Validated, strongly typed application configuration. */
export const env = parsed.data;
