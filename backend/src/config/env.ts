import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive(),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_ORIGIN: z.string().url(),
  ADMIN_TOTP_ENCRYPTION_KEY: z.string().regex(/^[0-9a-fA-F]{64}$/).optional(),
  ADMIN_TOTP_ENCRYPTION_KEY_OLD: z.string().regex(/^[0-9a-fA-F]{64}$/).optional(),
  DEMO_CUSTOMER_NAME: z.string().min(2).optional(),
  DEMO_CUSTOMER_EMAIL: z.string().email().optional(),
  DEMO_CUSTOMER_PASSWORD: z.string().min(12).optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
  throw new Error(`Invalid environment configuration: ${issues}`);
}

if (parsed.data.JWT_SECRET.toLowerCase().includes('replace-with')) {
  throw new Error('Invalid environment configuration: JWT_SECRET must be replaced with a private value.');
}

if (parsed.data.NODE_ENV !== 'test' && !parsed.data.ADMIN_TOTP_ENCRYPTION_KEY) {
  throw new Error('Invalid environment configuration: ADMIN_TOTP_ENCRYPTION_KEY is required.');
}

/** Validated, strongly typed application configuration. */
export const env = parsed.data;
