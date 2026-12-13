// Point the application at the dedicated PostgreSQL test database before any
// module imports `src/config/env`.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://postgres@localhost:5432/stage_pass_test?schema=public';
process.env.ADMIN_TOTP_ENCRYPTION_KEY =
  process.env.TEST_ADMIN_TOTP_ENCRYPTION_KEY ?? 'test-only-totp-encryption-key-0123456789';

jest.setTimeout(30_000);
