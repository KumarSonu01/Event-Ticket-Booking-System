import { createHash } from 'node:crypto';
import { prisma } from '../../db/prisma';

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;

/** Returns a non-reversible key for an email and source IP pair. */
export function loginAttemptKey(email: string, ip: string): string {
  return createHash('sha256').update(`${email.toLowerCase()}\0${ip}`).digest('hex');
}

/** Checks whether a login pair is currently locked. */
export async function isLoginLocked(key: string): Promise<boolean> {
  const attempt = await prisma.loginAttempt.findUnique({ where: { key } });
  return Boolean(attempt?.lockedUntil && attempt.lockedUntil.getTime() > Date.now());
}

/** Records a failed login and locks the pair after five failures in 15 minutes. */
export async function recordFailedLogin(key: string): Promise<void> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - WINDOW_MS);
  const current = await prisma.loginAttempt.findUnique({ where: { key } });
  if (
    !current ||
    current.windowStartedAt < cutoff ||
    (current.lockedUntil !== null && current.lockedUntil.getTime() <= now.getTime())
  ) {
    const updated = await prisma.loginAttempt.upsert({
      where: { key },
      create: { key, failures: 1, windowStartedAt: now },
      update: {
        failures: { increment: 1 },
        windowStartedAt: now,
        lockedUntil: null,
      },
    });
    if (updated.failures >= MAX_FAILURES) {
      await prisma.loginAttempt.update({
        where: { key },
        data: { lockedUntil: new Date(now.getTime() + LOCK_MS) },
      });
    }
    return;
  }

  const updated = await prisma.loginAttempt.update({
    where: { key },
    data: { failures: { increment: 1 } },
  });
  if (updated.failures >= MAX_FAILURES) {
    await prisma.loginAttempt.update({
      where: { key },
      data: { lockedUntil: new Date(now.getTime() + LOCK_MS) },
    });
  }
}

/** Clears accumulated failures after a successful login. */
export async function clearLoginAttempt(key: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({ where: { key } });
}
