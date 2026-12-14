import { ApiError } from '../errors';
import {
  LOGIN_LOCK_MESSAGE,
  LOGIN_WINDOW_MS,
  MAX_LOGIN_FAILURES,
} from '../constants';
import { prisma } from '../../db/prisma';

/** Separate abuse buckets for the customer and admin pipelines. */
export type LoginScope = 'customer' | 'admin';

/** Builds the stable limiter key for one email plus IP within a pipeline. */
function attemptKey(scope: LoginScope, email: string, ip: string | null): string {
  return `${scope}|${email.trim().toLowerCase()}|${ip ?? 'unknown'}`;
}

/**
 * Throws `429 TOO_MANY_ATTEMPTS` while an email plus IP is locked.
 *
 * Expired locks are discarded so the next failure starts a fresh window.
 */
export async function assertLoginAllowed(
  scope: LoginScope,
  email: string,
  ip: string | null,
  now: Date = new Date(),
): Promise<void> {
  const key = attemptKey(scope, email, ip);
  const record = await prisma.loginAttempt.findUnique({ where: { key } });
  if (!record?.lockedUntil) return;

  if (record.lockedUntil.getTime() > now.getTime()) {
    throw new ApiError(429, 'TOO_MANY_ATTEMPTS', LOGIN_LOCK_MESSAGE);
  }
  await prisma.loginAttempt.deleteMany({ where: { key } });
}

/**
 * Records a failed sign-in. The fifth failure inside a 15-minute window locks
 * the email plus IP for a further 15 minutes.
 */
export async function recordLoginFailure(
  scope: LoginScope,
  email: string,
  ip: string | null,
  now: Date = new Date(),
): Promise<void> {
  const key = attemptKey(scope, email, ip);
  const record = await prisma.loginAttempt.findUnique({ where: { key } });
  const windowExpired =
    !record || now.getTime() - record.windowStartedAt.getTime() > LOGIN_WINDOW_MS;

  if (windowExpired) {
    await prisma.loginAttempt.upsert({
      where: { key },
      create: { key, attempts: 1, windowStartedAt: now },
      update: { attempts: 1, windowStartedAt: now, lockedUntil: null },
    });
    return;
  }

  const attempts = record.attempts + 1;
  await prisma.loginAttempt.update({
    where: { key },
    data: {
      attempts,
      lockedUntil:
        attempts >= MAX_LOGIN_FAILURES ? new Date(now.getTime() + LOGIN_WINDOW_MS) : null,
    },
  });
}

/** Clears the failure counter after a successful sign-in. */
export async function clearLoginFailures(
  scope: LoginScope,
  email: string,
  ip: string | null,
): Promise<void> {
  await prisma.loginAttempt.deleteMany({ where: { key: attemptKey(scope, email, ip) } });
}
