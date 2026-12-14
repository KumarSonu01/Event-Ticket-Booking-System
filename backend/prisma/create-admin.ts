import { stdin as input, stdout as output } from 'node:process';
import { createInterface } from 'node:readline/promises';
import { prisma } from '../src/db/prisma';
import { ApiError } from '../src/common/errors';
import { createAdminAccount } from '../src/modules/admin-auth/admin-auth.service';

/**
 * Interactive admin provisioning. This is the only supported way to create an
 * ADMIN account; public sign-up and the seed script cannot.
 */
async function main(): Promise<void> {
  const rl = createInterface({ input, output });
  try {
    const email = (await rl.question('Admin email: ')).trim();
    const password = await rl.question('Admin password (minimum 12 characters): ');
    const created = await createAdminAccount({ email, password });

    // eslint-disable-next-line no-console
    console.log('\nAdmin account created. The TOTP secret is shown once.\n');
    // eslint-disable-next-line no-console
    console.log(`Email: ${created.user.email}`);
    // eslint-disable-next-line no-console
    console.log(`otpauth URI: ${created.otpauthUri}`);
    // eslint-disable-next-line no-console
    console.log('\nAdd the URI to an authenticator app now; it cannot be displayed again.');
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  // eslint-disable-next-line no-console
  console.error(error instanceof ApiError ? error.message : error);
  process.exitCode = 1;
});
