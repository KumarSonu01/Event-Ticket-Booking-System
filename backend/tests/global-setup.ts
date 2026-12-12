import { execFileSync } from 'node:child_process';
import path from 'node:path';

/**
 * Applies Prisma migrations to the dedicated PostgreSQL test database before
 * the suite runs. The brief forbids in-memory/SQLite databases, so tests use a
 * real PostgreSQL schema.
 */
export default function globalSetup(): void {
  const testUrl =
    process.env.TEST_DATABASE_URL ??
    'postgresql://postgres@localhost:5432/stage_pass_test?schema=public';

  const prismaCli = path.join(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js');
  execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: 'pipe',
  });
}
