import bcrypt from 'bcrypt';
import type { User } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { ApiError } from '../../common/errors';
import { env } from '../../config/env';
import { signAuthToken } from '../../common/utils/jwt';
import type { LoginInput, RegisterInput } from './auth.schemas';

const BCRYPT_ROUNDS = 10;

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
 * Authenticates a user. Login failures always return the same message so the
 * API never reveals whether an email exists.
 */
export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const passwordMatches = user ? await bcrypt.compare(input.password, user.passwordHash) : false;

  if (!user || !passwordMatches) {
    throw ApiError.unauthenticated('Email or password is incorrect.');
  }

  if (user.role === 'ADMIN' && env.ADMIN_ACCESS_CODE) {
    if (input.accessCode !== env.ADMIN_ACCESS_CODE) {
      throw ApiError.unauthenticated('Admin access code is incorrect.');
    }
  }

  return {
    token: signAuthToken({ sub: user.id, role: user.role, email: user.email }),
    user: toPublicUser(user),
  };
}
