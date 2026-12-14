import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import { authenticator } from 'otplib';
import type { Booking, Event, Prisma, Role, User } from '@prisma/client';
import { prisma } from '../../src/db/prisma';
import { encryptSecret } from '../../src/common/utils/crypto';
import { signAdminToken, signAuthToken } from '../../src/common/utils/jwt';

/** Deletes all rows between tests, keeping the schema intact. */
export async function resetDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe(
<<<<<<< HEAD
    'TRUNCATE TABLE "Booking", "Event", "User", "LoginAttempt" RESTART IDENTITY CASCADE',
=======
    'TRUNCATE TABLE "AdminAuditLog", "AdminSession", "LoginAttempt", "Booking", "Event", "User" RESTART IDENTITY CASCADE',
>>>>>>> origin/main
  );
}

/** Creates a user with a known password and returns it. */
export async function createUser(
  overrides: Partial<Pick<User, 'name' | 'email' | 'role' | 'age'>> = {},
): Promise<User> {
  return prisma.user.create({
    data: {
      name: overrides.name ?? 'Test User',
      email: overrides.email ?? `user-${randomUUID()}@example.com`,
      passwordHash: await bcrypt.hash('Password@123', 4),
      role: (overrides.role ?? 'CUSTOMER') as Role,
      age: overrides.age ?? null,
    },
  });
}

/** An admin fixture with a plaintext TOTP secret available to tests. */
export interface AdminFixture {
  user: User;
  password: string;
  secret: string;
  currentCode: () => string;
}

/** Creates an ADMIN user with an encrypted TOTP secret and a known password. */
export async function createAdminWithTotp(
  overrides: { email?: string; password?: string } = {},
): Promise<AdminFixture> {
  const password = overrides.password ?? 'AdminPassword@123';
  const secret = authenticator.generateSecret();
  const user = await prisma.user.create({
    data: {
      name: 'Test Admin',
      email: overrides.email ?? `admin-${randomUUID()}@example.com`,
      passwordHash: await bcrypt.hash(password, 4),
      role: 'ADMIN',
      totpSecret: encryptSecret(secret),
    },
  });
  return { user, password, secret, currentCode: () => authenticator.generate(secret) };
}

/** Signs a valid customer access token for a user. */
export function tokenFor(user: User): string {
  return signAuthToken({ sub: user.id, role: user.role, email: user.email });
}

<<<<<<< HEAD
/** Creates an active admin cookie session for protected-route integration tests. */
export async function adminCookieFor(user: User): Promise<string> {
  const sessionId = randomUUID();
  await prisma.adminSession.create({
    data: {
      id: sessionId,
=======
/** Signs an admin token without persisting a session (for negative tests). */
export function adminTokenFor(user: User, sessionId = randomUUID()): string {
  return signAdminToken({ sub: user.id, email: user.email, jti: sessionId });
}

/** Creates a server-side admin session and returns the `sp_admin` cookie. */
export async function adminCookieFor(user: User): Promise<string> {
  const session = await prisma.adminSession.create({
    data: {
>>>>>>> origin/main
      adminId: user.id,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });
<<<<<<< HEAD
  const token = signAuthToken({
    sub: user.id,
    role: 'ADMIN',
    email: user.email,
    aud: 'admin',
    jti: sessionId,
  });
  return `sp_admin=${token}`;
}

/** Returns the cookie and CSRF header used by protected admin mutations. */
export async function adminSessionHeaders(user: User): Promise<Record<string, string>> {
  return {
    Cookie: await adminCookieFor(user),
    'X-Requested-With': 'Stage-Pass',
=======
  const token = signAdminToken({ sub: user.id, email: user.email, jti: session.id });
  return `sp_admin=${token}`;
}

/** Builds the cookie plus anti-CSRF header required by admin routes. */
export async function adminAuthHeaders(user: User): Promise<Record<string, string>> {
  return {
    Cookie: await adminCookieFor(user),
    'X-Requested-With': 'XMLHttpRequest',
>>>>>>> origin/main
  };
}

/** Builds event data with sensible defaults and a unique code. */
export function eventData(overrides: Partial<Prisma.EventUncheckedCreateInput> = {}) {
  return {
    eventCode: `SP-${Math.floor(Math.random() * 9000 + 1000)}`,
    name: 'Midnight Echoes Live',
    headliner: 'The Midnight Echoes',
    venue: 'Chakradharpur Arena',
    category: 'CONCERT' as const,
    layout: 'SEATED' as const,
    dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    priceCents: 120_000,
    seatsAvailable: 40,
    ...overrides,
  };
}

/** Creates an event directly through Prisma. */
export function createEvent(overrides: Partial<Prisma.EventUncheckedCreateInput> = {}): Promise<Event> {
  return prisma.event.create({ data: eventData(overrides) });
}

/** Creates a booking directly through Prisma. */
export function createBooking(
  userId: string,
  eventId: string,
  overrides: Partial<Prisma.BookingUncheckedCreateInput> = {},
): Promise<Booking> {
  return prisma.booking.create({
    data: {
      reference: `TKT-${Math.floor(Math.random() * 9000 + 1000)}`,
      userId,
      eventId,
      tickets: 1,
      totalPriceCents: 120_000,
      status: 'CONFIRMED',
      ...overrides,
    },
  });
}
