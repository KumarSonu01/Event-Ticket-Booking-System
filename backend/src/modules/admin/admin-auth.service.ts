import { randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import { prisma } from '../../db/prisma';
import { ApiError } from '../../common/errors';
import { signAuthToken } from '../../common/utils/jwt';
import { decryptTotpSecret, verifyTotpCode } from '../../common/utils/totp';
import { toPublicUser, type PublicUser } from '../auth/auth.service';
import {
  clearLoginAttempt,
  isLoginLocked,
  loginAttemptKey,
  recordFailedLogin,
} from '../auth/login-throttle.service';
import type { AdminLoginInput } from './admin-auth.schemas';

const SESSION_TTL_MS = 15 * 60 * 1000;
const GENERIC_LOGIN_ERROR = 'Email, password or authenticator code is incorrect.';
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(randomBytes(32).toString('hex'), 12);

export interface AdminLoginResult {
  token: string;
  user: PublicUser;
}

/** Authenticates an administrator with a password and a valid TOTP code. */
export async function loginAdmin(
  input: AdminLoginInput,
  ip: string,
): Promise<AdminLoginResult> {
  const attemptKey = loginAttemptKey(input.email, ip);
  const locked = await isLoginLocked(attemptKey);
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const passwordMatches = await bcrypt.compare(
    input.password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );
  const totpCode = input.totpCode ?? '';
  const totpMatches =
    user?.role === 'ADMIN' &&
    user.encryptedTotpSecret &&
    /^\d{6}$/.test(totpCode)
      ? verifyTotpCode(totpCode, decryptTotpSecret(user.encryptedTotpSecret))
      : false;

  if (locked || !user || user.role !== 'ADMIN' || !passwordMatches || !totpMatches) {
    if (!locked) {
      await recordFailedLogin(attemptKey);
    }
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

/** Revokes the current admin session and records the logout event atomically. */
export async function logoutAdmin(adminId: string, sessionId: string, ip: string): Promise<void> {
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
