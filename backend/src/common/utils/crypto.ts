import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { env } from '../../config/env';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const VERSION = 'v1';

/** Derives a stable 32-byte key from the configured encryption secret. */
function encryptionKey(): Buffer {
  return createHash('sha256').update(env.ADMIN_TOTP_ENCRYPTION_KEY, 'utf8').digest();
}

/**
 * Encrypts a TOTP secret with AES-256-GCM.
 *
 * The returned value is safe to persist: `v1.<iv>.<tag>.<ciphertext>` in
 * base64url. Rotating `ADMIN_TOTP_ENCRYPTION_KEY` makes existing values
 * unreadable, so admins must be re-enrolled.
 */
export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString('base64url'), tag.toString('base64url'), ciphertext.toString('base64url')].join(
    '.',
  );
}

/**
 * Decrypts a value produced by {@link encryptSecret}.
 *
 * @throws Error when the payload or key is invalid.
 */
export function decryptSecret(payload: string): string {
  const [version, iv, tag, ciphertext] = payload.split('.');
  if (version !== VERSION || !iv || !tag || !ciphertext) {
    throw new Error('Unsupported encrypted secret format.');
  }
  const decipher = createDecipheriv(ALGORITHM, encryptionKey(), Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(ciphertext, 'base64url')),
    decipher.final(),
  ]);
  return plaintext.toString('utf8');
}
