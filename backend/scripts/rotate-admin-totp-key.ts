import { prisma } from '../src/db/prisma';
import { decryptTotpSecret, encryptTotpSecret } from '../src/common/utils/totp';
import { env } from '../src/config/env';

async function main(): Promise<void> {
  const oldKey = env.ADMIN_TOTP_ENCRYPTION_KEY_OLD;
  const newKey = env.ADMIN_TOTP_ENCRYPTION_KEY;
  if (!oldKey || !newKey || oldKey === newKey) {
    throw new Error('Set distinct ADMIN_TOTP_ENCRYPTION_KEY_OLD and ADMIN_TOTP_ENCRYPTION_KEY values.');
  }

  const accounts = await prisma.user.findMany({
    where: { encryptedTotpSecret: { not: null } },
    select: { id: true, encryptedTotpSecret: true },
  });
  const updates = accounts.map((account) => {
    if (!account.encryptedTotpSecret) {
      throw new Error('An administrator TOTP secret is missing during key rotation.');
    }
    const secret = decryptTotpSecret(account.encryptedTotpSecret, oldKey);
    return {
      id: account.id,
      encryptedTotpSecret: encryptTotpSecret(secret, newKey),
    };
  });

  await prisma.$transaction(
    updates.map((account) =>
      prisma.user.update({
        where: { id: account.id },
        data: { encryptedTotpSecret: account.encryptedTotpSecret },
      }),
    ),
  );

  process.stdout.write(`Re-encrypted TOTP secrets for ${updates.length} administrator account(s).\n`);
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : 'TOTP key rotation failed.'}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
