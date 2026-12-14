import { prisma } from '../src/db/prisma';
import { env } from '../src/config/env';
import { adminProvisionSchema } from '../src/modules/admin/admin-auth.schemas';
import { ensureAdminAccount } from '../src/modules/admin/admin-auth.service';

/**
 * Creates or updates the configured administrator.
 *
 * Reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from the environment so the script is
 * safe to re-run in local development and CI. It never prints the password.
 */
async function main(): Promise<void> {
  const parsed = adminProvisionSchema.safeParse({
    email: env.ADMIN_EMAIL,
    password: env.ADMIN_PASSWORD,
  });
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => issue.message).join('; ');
    throw new Error(`Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env. ${issues}`);
  }

  const { created, user } = await ensureAdminAccount(parsed.data);
  // eslint-disable-next-line no-console
  console.log(`${created ? 'Created' : 'Updated'} administrator ${user.email}.`);
}

main()
  .catch((error: unknown) => {
    // eslint-disable-next-line no-console
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
