import { stdin, stdout } from 'node:process';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { prisma } from '../src/db/prisma';
import { encryptTotpSecret, generateTotpSecret, totpProvisioningUri } from '../src/common/utils/totp';

function prompt(label: string, hidden = false): Promise<string> {
  if (!stdin.isTTY) {
    return Promise.reject(new Error('Admin creation requires an interactive terminal.'));
  }
  stdout.write(label);
  stdin.setRawMode(true);
  stdin.resume();

  return new Promise((resolve, reject) => {
    let value = '';
    const onData = (chunk: Buffer): void => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003') {
          stdin.setRawMode(false);
          stdin.off('data', onData);
          stdout.write('\n');
          reject(new Error('Admin creation cancelled.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          stdin.setRawMode(false);
          stdin.off('data', onData);
          stdout.write('\n');
          resolve(value);
          return;
        }
        if (character === '\u007f' || character === '\b') {
          value = value.slice(0, -1);
          stdout.write('\b \b');
          continue;
        }
        value += character;
        stdout.write(hidden ? '*' : character);
      }
    };
    stdin.on('data', onData);
  });
}

async function main(): Promise<void> {
  try {
    const email = z.string().email().safeParse((await prompt('Admin email: ')).trim().toLowerCase());
    if (!email.success) {
      throw new Error('Enter a valid email address.');
    }

    const password = await prompt('Password (minimum 12 characters): ', true);
    if (password.length < 12) {
      throw new Error('Admin passwords must be at least 12 characters.');
    }
    const confirmation = await prompt('Confirm password: ', true);
    if (password !== confirmation) {
      throw new Error('Passwords do not match.');
    }

    const totpSecret = generateTotpSecret();
    const existing = await prisma.user.findUnique({ where: { email: email.data } });
    if (existing && existing.role !== 'ADMIN') {
      throw new Error('That email belongs to a customer account; choose a different admin email.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const encryptedTotpSecret = encryptTotpSecret(totpSecret);
    const data = {
      name: email.data.split('@')[0],
      email: email.data,
      passwordHash,
      role: 'ADMIN' as const,
      encryptedTotpSecret,
    };
    const admin = existing
      ? await prisma.$transaction(async (tx) => {
          const updated = await tx.user.update({ where: { id: existing.id }, data });
          await tx.adminSession.updateMany({
            where: { adminId: existing.id, revokedAt: null },
            data: { revokedAt: new Date() },
          });
          return updated;
        })
      : await prisma.user.create({ data });

    stdout.write(`${existing ? 'Reset' : 'Created'} administrator ${admin.email}.\n`);
    stdout.write('Add this authenticator URI to your authenticator app now; it will not be shown again:\n');
    stdout.write(`${totpProvisioningUri(admin.email, totpSecret)}\n`);
  } finally {
    stdin.setRawMode?.(false);
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  stdout.write(`${error instanceof Error ? error.message : 'Admin creation failed.'}\n`);
  process.exitCode = 1;
});
