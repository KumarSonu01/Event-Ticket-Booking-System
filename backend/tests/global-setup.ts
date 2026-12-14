import { execFileSync } from 'node:child_process';
import path from 'node:path';
import dotenv from 'dotenv';

/**
 * Applies Prisma migrations to the dedicated PostgreSQL test database before
 * the suite runs. The brief forbids in-memory/SQLite databases, so tests use a
 * real PostgreSQL schema.
 */
export default function globalSetup(): void {
  dotenv.config({ quiet: true });
  const testUrl = process.env.TEST_DATABASE_URL;
  if (!testUrl) {
    throw new Error('TEST_DATABASE_URL must point to a dedicated PostgreSQL test database.');
  }

  const prismaCli = path.join(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js');
  execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: 'pipe',
  });
}
