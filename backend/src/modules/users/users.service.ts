import bcrypt from 'bcrypt';
import sharp from 'sharp';
import { prisma } from '../../db/prisma';
import { ApiError } from '../../common/errors';
import { ALLOWED_AVATAR_MIME_TYPES, MAX_AVATAR_BYTES } from '../../common/constants';
import { toPublicUser, type PublicUser } from '../auth/auth.service';
import type { z } from 'zod';
import type { avatarSchema, changePasswordSchema, updateProfileSchema } from './users.schemas';

/** Returns the authenticated user's profile. */
export async function getProfile(userId: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw ApiError.notFound('User not found.');
  }
  return toPublicUser(user);
}

/** Updates the authenticated user's profile fields. */
export async function updateProfile(
  userId: string,
  input: z.infer<typeof updateProfileSchema>,
): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw ApiError.notFound('User not found.');
  }

  if (input.email && input.email !== user.email) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw ApiError.validation('This email is already registered.', [
        { field: 'email', message: 'This email is already registered.' },
      ]);
    }
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.age !== undefined ? { age: input.age } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
    },
  });
  return toPublicUser(updated);
}

/** Changes the authenticated user's password after verifying the current one. */
export async function changePassword(
  userId: string,
  input: z.infer<typeof changePasswordSchema>,
): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw ApiError.notFound('User not found.');
  }
  const matches = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!matches) {
    throw ApiError.validation('Current password is incorrect.', [
      { field: 'currentPassword', message: 'Current password is incorrect.' },
    ]);
  }
  const passwordHash = await bcrypt.hash(input.newPassword, 10);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
}

const DATA_URL_PATTERN = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;

async function validateDecodedAvatar(buffer: Buffer, declaredMime: string): Promise<void> {
  let actualFormat: string;
  try {
    const decoded = await sharp(buffer, { failOn: 'error', limitInputPixels: 16_777_216 })
      .resize(1, 1, { fit: 'inside' })
      .toBuffer({ resolveWithObject: true });
    actualFormat = decoded.info.format;
  } catch {
    throw ApiError.validation('Avatar must contain a valid PNG, JPEG or WebP image.', [
      { field: 'dataUrl', message: 'Avatar must contain a valid PNG, JPEG or WebP image.' },
    ]);
  }
  const actualMime =
    actualFormat === 'png'
      ? 'image/png'
      : actualFormat === 'jpeg'
        ? 'image/jpeg'
        : actualFormat === 'webp'
          ? 'image/webp'
          : null;
  if (actualMime !== declaredMime) {
    throw ApiError.validation('Avatar type does not match its image data.', [
      { field: 'dataUrl', message: 'Avatar type does not match its image data.' },
    ]);
  }
}

/** Stores a validated base64 avatar data URL (max 300 KB). */
export async function updateAvatar(
  userId: string,
  input: z.infer<typeof avatarSchema>,
): Promise<PublicUser> {
  const match = DATA_URL_PATTERN.exec(input.dataUrl);
  if (!match) {
    throw ApiError.validation('Avatar must be a PNG, JPEG or WebP image.', [
      { field: 'dataUrl', message: 'Avatar must be a PNG, JPEG or WebP image.' },
    ]);
  }
<<<<<<< HEAD
  const mimeType = match[1] as (typeof ALLOWED_AVATAR_MIME_TYPES)[number];
  if (!ALLOWED_AVATAR_MIME_TYPES.includes(mimeType)) {
    throw ApiError.validation('Unsupported image type.', [
      { field: 'dataUrl', message: 'Unsupported image type.' },
    ]);
  }
  const base64 = match[2];
  const imageBytes = Buffer.from(base64, 'base64');
  const byteLength = imageBytes.length;
  if (byteLength > MAX_AVATAR_BYTES) {
=======

  const declaredType = match[1] as (typeof ALLOWED_AVATAR_MIME_TYPES)[number];
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length > MAX_AVATAR_BYTES) {
>>>>>>> origin/main
    throw ApiError.validation('Avatar must be 300 KB or smaller.', [
      { field: 'dataUrl', message: 'Avatar must be 300 KB or smaller.' },
    ]);
  }

<<<<<<< HEAD
  await validateDecodedAvatar(imageBytes, mimeType);
=======
  let detectedType: (typeof ALLOWED_AVATAR_MIME_TYPES)[number] | null = null;
  try {
    const image = sharp(bytes, { failOn: 'error', limitInputPixels: 40_000_000 });
    const metadata = await image.metadata();
    if (metadata.format === 'png') detectedType = 'image/png';
    if (metadata.format === 'jpeg') detectedType = 'image/jpeg';
    if (metadata.format === 'webp') detectedType = 'image/webp';
    await image.resize({ width: 1, height: 1, fit: 'inside' }).toBuffer();
  } catch {
    detectedType = null;
  }

  if (!detectedType) {
    throw ApiError.validation('Avatar must be a PNG, JPEG or WebP image.', [
      { field: 'dataUrl', message: 'Avatar must be a PNG, JPEG or WebP image.' },
    ]);
  }
  if (detectedType !== declaredType) {
    throw ApiError.validation('Avatar content does not match the declared image type.', [
      { field: 'dataUrl', message: 'Avatar content does not match the declared image type.' },
    ]);
  }

>>>>>>> origin/main
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { avatarDataUrl: input.dataUrl },
  });
  return toPublicUser(updated);
}
