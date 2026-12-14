// Point the application at the dedicated PostgreSQL test database before any
// module imports `src/config/env`.
import dotenv from 'dotenv';

dotenv.config({ quiet: true });
process.env.NODE_ENV = 'test';
process.env.ADMIN_TOTP_ENCRYPTION_KEY = '0'.repeat(64);
if (!process.env.TEST_DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL must point to a dedicated PostgreSQL test database.');
}
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

jest.setTimeout(30_000);
