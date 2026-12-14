import { randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import { prisma } from '../../db/prisma';
import { ApiError } from '../../common/errors';
import { signAuthToken } from '../../common/utils/jwt';
import { toPublicUser, type PublicUser } from '../auth/auth.service';
import {
  clearLoginAttempt,
  isLoginLocked,
  loginAttemptKey,
  recordFailedLogin,
} from '../auth/login-throttle.service';
import type { AdminLoginInput } from './admin-auth.schemas';

const SESSION_TTL_MS = 15 * 60 * 1000;
const GENERIC_LOGIN_ERROR = 'Email or password is incorrect.';
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(randomBytes(32).toString('hex'), 12);
const ADMIN_PASSWORD_COST = 12;

export interface AdminLoginResult {
  token: string;
  user: PublicUser;
}

export interface AdminProvisionInput {
  email: string;
  password: string;
}

/** Authenticates an administrator with an email address and password only. */
export async function loginAdmin(
  input: AdminLoginInput,
  ip: string,
): Promise<AdminLoginResult> {
  const attemptKey = loginAttemptKey(input.email, ip);
  const locked = await isLoginLocked(attemptKey);
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  if (locked) {
    await prisma.adminAuditLog.create({
      data: {
        adminId: user?.role === 'ADMIN' ? user.id : null,
        action: 'LOGIN_FAILED',
        entityType: 'AdminSession',
        ip,
      },
    });
    throw new ApiError(
      429,
      'TOO_MANY_ATTEMPTS',
      'Too many failed sign-in attempts. Please try again in 15 minutes.',
    );
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );

  if (!user || user.role !== 'ADMIN' || !passwordMatches) {
    await recordFailedLogin(attemptKey);
    await prisma.adminAuditLog.create({
      data: {
        adminId: user?.role === 'ADMIN' ? user.id : null,
        action: 'LOGIN_FAILED',
        entityType: 'AdminSession',
        ip,
      },
    });
    throw ApiError.unauthenticated(GENERIC_LOGIN_ERROR);
  }

  await clearLoginAttempt(attemptKey);
  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const token = signAuthToken({
    sub: user.id,
    role: 'ADMIN',
    email: user.email,
    aud: 'admin',
    jti: sessionId,
  });

  await prisma.$transaction([
    prisma.adminSession.create({
      data: { id: sessionId, adminId: user.id, expiresAt },
    }),
    prisma.adminAuditLog.create({
      data: {
        adminId: user.id,
        action: 'LOGIN_SUCCESS',
        entityType: 'AdminSession',
        entityId: sessionId,
        ip,
      },
    }),
  ]);

  return { token, user: toPublicUser(user) };
}

/** Returns the admin identity for a validated cookie session. */
export async function getAdminSession(adminId: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id: adminId } });
  if (!user || user.role !== 'ADMIN') {
    throw ApiError.unauthenticated('Admin session is invalid or has expired.');
  }
  return toPublicUser(user);
}

/**
 * Creates or updates an administrator account from trusted server-side input.
 *
 * Only the `seed:admin` script calls this. Existing customer accounts are never
 * promoted, and re-running the script rotates the password and revokes any live
 * sessions for that administrator.
 */
export async function ensureAdminAccount(
  input: AdminProvisionInput,
): Promise<{ created: boolean; user: PublicUser }> {
  const email = input.email.trim().toLowerCase();
  if (input.password.length < 12) {
    throw ApiError.validation('Admin passwords must be at least 12 characters.', [
      { field: 'password', message: 'Admin passwords must be at least 12 characters.' },
    ]);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && existing.role !== 'ADMIN') {
    throw ApiError.validation('That email belongs to a customer account.', [
      { field: 'email', message: 'That email belongs to a customer account.' },
    ]);
  }

  const passwordHash = await bcrypt.hash(input.password, ADMIN_PASSWORD_COST);
  const user = await prisma.$transaction(async (tx) => {
    const saved = existing
      ? await tx.user.update({
          where: { id: existing.id },
          data: { role: 'ADMIN', passwordHash },
        })
      : await tx.user.create({
          data: {
            name: email.split('@')[0] ?? 'Administrator',
            email,
            passwordHash,
            role: 'ADMIN',
          },
        });

    await tx.adminSession.updateMany({
      where: { adminId: saved.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await tx.adminAuditLog.create({
      data: {
        adminId: saved.id,
        action: existing ? 'ADMIN_PASSWORD_ROTATED' : 'ADMIN_CREATED',
        entityType: 'AdminSession',
        ip: 'seed-script',
      },
    });
    return saved;
  });

  return { created: !existing, user: toPublicUser(user) };
}

/** Revokes the current admin session and records the logout event atomically. */
export async function logoutAdmin(
  adminId: string,
  sessionId: string,
  ip: string,
): Promise<void> {
  await prisma.$transaction([
    prisma.adminSession.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    }),
    prisma.adminAuditLog.create({
      data: {
        adminId,
        action: 'LOGOUT',
        entityType: 'AdminSession',
        entityId: sessionId,
        ip,
      },
    }),
  ]);
}
