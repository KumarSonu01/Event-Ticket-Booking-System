import bcrypt from 'bcrypt';
import { JsonWebTokenError } from 'jsonwebtoken';
import { authenticator } from 'otplib';
import { prisma } from '../../db/prisma';
import { ApiError } from '../../common/errors';
import { ADMIN_SESSION_TTL_MS } from '../../common/constants';
import { decryptSecret, encryptSecret } from '../../common/utils/crypto';
import {
  signAdminToken,
  verifyAdminToken,
  type AdminTokenPayload,
} from '../../common/utils/jwt';
import {
  assertLoginAllowed,
  clearLoginFailures,
  recordLoginFailure,
} from '../../common/utils/login-attempts';
import { toPublicUser, type PublicUser } from '../auth/auth.service';
import { recordAdminAudit } from '../admin/audit.service';
import type { AdminLoginInput } from './admin-auth.schemas';

/** One generic message for every admin sign-in failure. */
const GENERIC_LOGIN_ERROR = 'Email, password, or verification code is incorrect.';
const BCRYPT_ROUNDS = 12;

/** Allows one 30-second time step of clock drift when checking TOTP codes. */
authenticator.options = { window: 1 };

/** Comparison hash used to keep unknown-email responses timing-safe. */
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('stage-pass-dummy-password', BCRYPT_ROUNDS);

/** Context required to authenticate and audit an admin request. */
export interface AdminRequestMeta {
  ip: string | null;
}

/** Successful admin sign-in, including the ephemeral session token. */
export interface AdminLoginResult {
  user: PublicUser;
  token: string;
  expiresAt: Date;
}

/** Credentials accepted by the provisioning service and CLI. */
export interface CreateAdminInput {
  email: string;
  password: string;
}

/** Result of provisioning an admin, shown once to the operator. */
export interface CreatedAdmin {
  user: PublicUser;
  secret: string;
  otpauthUri: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Provisions an ADMIN account with bcrypt cost 12 and an encrypted TOTP
 * secret. Only the `create-admin` CLI calls this.
 */
export async function createAdminAccount(input: CreateAdminInput): Promise<CreatedAdmin> {
  const email = input.email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    throw ApiError.validation('Enter a valid email address.', [
      { field: 'email', message: 'Enter a valid email address.' },
    ]);
  }
  if (input.password.length < 12) {
    throw ApiError.validation('Admin passwords must be at least 12 characters.', [
      { field: 'password', message: 'Admin passwords must be at least 12 characters.' },
    ]);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw ApiError.validation('This email is already registered.', [
      { field: 'email', message: 'This email is already registered.' },
    ]);
  }

  const secret = authenticator.generateSecret();
  const user = await prisma.user.create({
    data: {
      name: 'Stage Pass Admin',
      email,
      passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
      role: 'ADMIN',
      totpSecret: encryptSecret(secret),
    },
  });

  return {
    user: toPublicUser(user),
    secret,
    otpauthUri: authenticator.keyuri(email, 'Stage Pass Admin', secret),
  };
}

/** Returns true when the six-digit code matches the stored encrypted secret. */
function verifyTotpCode(encryptedSecret: string, code: string | undefined): boolean {
  if (!code || !/^\d{6}$/.test(code)) return false;
  try {
    return authenticator.check(code, decryptSecret(encryptedSecret));
  } catch {
    return false;
  }
}

/**
 * Authenticates an admin with password plus mandatory TOTP. The same generic
 * error is returned for unknown emails, wrong passwords and wrong codes, and
 * every failure counts toward the email-plus-IP lockout.
 */
export async function loginAdmin(
  input: AdminLoginInput,
  meta: AdminRequestMeta,
): Promise<AdminLoginResult> {
  try {
    await assertLoginAllowed('admin', input.email, meta.ip);
  } catch (error) {
    if (error instanceof ApiError && error.code === 'TOO_MANY_ATTEMPTS') {
      const user = await prisma.user.findUnique({ where: { email: input.email } });
      await recordAdminAudit({
        adminId: user?.role === 'ADMIN' ? user.id : null,
        action: 'ADMIN_LOGIN_FAILED',
        entityType: 'User',
        entityId: user?.id ?? input.email,
        ip: meta.ip,
      });
    }
    throw error;
  }

  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const passwordHash = user?.role === 'ADMIN' ? user.passwordHash : DUMMY_PASSWORD_HASH;
  const passwordMatches = await bcrypt.compare(input.password, passwordHash);
  const totpMatches =
    user?.role === 'ADMIN' && user.totpSecret
      ? verifyTotpCode(user.totpSecret, input.totpCode)
      : false;

  if (!user || user.role !== 'ADMIN' || !passwordMatches || !totpMatches) {
    await recordLoginFailure('admin', input.email, meta.ip);
    await recordAdminAudit({
      adminId: user?.role === 'ADMIN' ? user.id : null,
      action: 'ADMIN_LOGIN_FAILED',
      entityType: 'User',
      entityId: user?.id ?? input.email,
      ip: meta.ip,
    });
    throw ApiError.unauthenticated(GENERIC_LOGIN_ERROR);
  }

  await clearLoginFailures('admin', input.email, meta.ip);

  const expiresAt = new Date(Date.now() + ADMIN_SESSION_TTL_MS);
  const session = await prisma.adminSession.create({
    data: { adminId: user.id, expiresAt },
  });
  const token = signAdminToken({ sub: user.id, email: user.email, jti: session.id });

  await recordAdminAudit({
    adminId: user.id,
    action: 'ADMIN_LOGIN',
    entityType: 'User',
    entityId: user.id,
    ip: meta.ip,
  });

  return { user: toPublicUser(user), token, expiresAt };
}

/**
 * Revokes the session behind a cookie, if it is still valid, and audits the
 * logout. Invalid or expired cookies are already unusable and can be cleared.
 */
export async function logoutAdmin(rawToken: string | undefined, meta: AdminRequestMeta): Promise<void> {
  if (!rawToken) return;
  let claims: AdminTokenPayload;
  try {
    claims = verifyAdminToken(rawToken);
  } catch (error) {
    if (error instanceof JsonWebTokenError) return;
    throw error;
  }

  const revoked = await prisma.adminSession.updateMany({
    where: { id: claims.jti, adminId: claims.sub, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (revoked.count === 0) return;

  await recordAdminAudit({
    adminId: claims.sub,
    action: 'ADMIN_LOGOUT',
    entityType: 'AdminSession',
    entityId: claims.jti,
    ip: meta.ip,
  });
}

/** Cookie attributes shared by login and logout. */
export const ADMIN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'strict' as const,
  path: '/',
  maxAge: ADMIN_SESSION_TTL_MS,
};
