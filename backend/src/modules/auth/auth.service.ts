import bcrypt from 'bcrypt';
import type { User } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { ApiError } from '../../common/errors';
import { signAuthToken } from '../../common/utils/jwt';
import {
  assertLoginAllowed,
  clearLoginFailures,
  recordLoginFailure,
} from '../../common/utils/login-attempts';
import type { LoginInput, RegisterInput } from './auth.schemas';

const BCRYPT_ROUNDS = 10;

/** Comparison hash used to keep unknown-email responses timing-safe. */
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('stage-pass-dummy-password', 10);

/** Public representation of a user (never includes the password hash). */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: User['role'];
  age: number | null;
  avatarDataUrl: string | null;
  createdAt: string;
}

/** Removes secrets from a Prisma user record. */
export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    age: user.age,
    avatarDataUrl: user.avatarDataUrl,
    createdAt: user.createdAt.toISOString(),
  };
}

/** Result returned by register/login. */
export interface AuthResult {
  token: string;
  user: PublicUser;
}

/**
 * Registers a new customer. The role is always CUSTOMER regardless of any
 * request input (the schema rejects a `role` field outright).
 */
export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw ApiError.validation('This email is already registered.', [
      { field: 'email', message: 'This email is already registered.' },
    ]);
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'CUSTOMER',
      age: input.age ?? null,
    },
  });

  return {
    token: signAuthToken({ sub: user.id, role: user.role, email: user.email }),
    user: toPublicUser(user),
  };
}

/**
 * Authenticates a customer. Admin accounts are refused here (they must use the
 * TOTP pipeline), and every failure counts toward the email-plus-IP lockout.
 * The same message is returned for unknown emails and wrong passwords.
 */
export async function loginUser(
  input: LoginInput,
  meta: { ip: string | null },
): Promise<AuthResult> {
  await assertLoginAllowed('customer', input.email, meta.ip);

  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const passwordHash = user?.role === 'CUSTOMER' ? user.passwordHash : DUMMY_PASSWORD_HASH;
  const passwordMatches = await bcrypt.compare(input.password, passwordHash);

  if (!user || user.role !== 'CUSTOMER' || !passwordMatches) {
    await recordLoginFailure('customer', input.email, meta.ip);
    throw ApiError.unauthenticated('Email or password is incorrect.');
  }

  await clearLoginFailures('customer', input.email, meta.ip);

  return {
    token: signAuthToken({ sub: user.id, role: user.role, email: user.email }),
    user: toPublicUser(user),
  };
}
