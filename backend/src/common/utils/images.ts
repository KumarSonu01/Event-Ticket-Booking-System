import sharp from 'sharp';
import { ApiError } from '../errors';
import { ALLOWED_AVATAR_MIME_TYPES, MAX_AVATAR_BYTES } from '../constants';

const DATA_URL_PATTERN = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;

/**
 * Validates a base64 image data URL by decoding the bytes on the server.
 *
 * Mirrors the avatar rules: PNG, JPEG or WebP only, real bytes must match the
 * declared MIME type, and the decoded payload must be 300 KB or smaller.
 *
 * @throws {ApiError} with a `VALIDATION_ERROR` when the image is unsafe.
 */
export async function validateImageDataUrl(dataUrl: string, field = 'imageDataUrl'): Promise<void> {
  const match = DATA_URL_PATTERN.exec(dataUrl);
  if (!match) {
    throw ApiError.validation('Image must be a PNG, JPEG or WebP data URL.', [
      { field, message: 'Image must be a PNG, JPEG or WebP data URL.' },
    ]);
  }

  const mimeType = match[1] as (typeof ALLOWED_AVATAR_MIME_TYPES)[number];
  const imageBytes = Buffer.from(match[2], 'base64');
  if (imageBytes.length > MAX_AVATAR_BYTES) {
    throw ApiError.validation('Image must be 300 KB or smaller.', [
      { field, message: 'Image must be 300 KB or smaller.' },
    ]);
  }

  let actualFormat: string;
  try {
    const decoded = await sharp(imageBytes, { failOn: 'error', limitInputPixels: 16_777_216 })
      .resize(1, 1, { fit: 'inside' })
      .toBuffer({ resolveWithObject: true });
    actualFormat = decoded.info.format;
  } catch {
    throw ApiError.validation('Image must contain a valid PNG, JPEG or WebP image.', [
      { field, message: 'Image must contain a valid PNG, JPEG or WebP image.' },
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
  if (actualMime !== mimeType) {
    throw ApiError.validation('Image type does not match its image data.', [
      { field, message: 'Image type does not match its image data.' },
    ]);
  }
}
