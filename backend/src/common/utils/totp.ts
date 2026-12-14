import { randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import { authenticator } from 'otplib';
import { env } from '../../config/env';

const ALGORITHM = 'aes-256-gcm';

function encryptionKey(value = env.ADMIN_TOTP_ENCRYPTION_KEY): Buffer {
  if (!value) {
    throw new Error('ADMIN_TOTP_ENCRYPTION_KEY is required for admin authentication.');
  }
  return Buffer.from(value, 'hex');
}

/** Encrypts an admin TOTP secret with AES-256-GCM for database storage. */
export function encryptTotpSecret(
  secret: string,
  key = env.ADMIN_TOTP_ENCRYPTION_KEY,
): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, encryptionKey(key), iv);
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString('base64url')}.${tag.toString('base64url')}.${ciphertext.toString('base64url')}`;
}

/** Decrypts a stored admin TOTP secret. */
export function decryptTotpSecret(
  encrypted: string,
  key = env.ADMIN_TOTP_ENCRYPTION_KEY,
): string {
  const [version, ivText, tagText, ciphertextText] = encrypted.split('.');
  if (version !== 'v1' || !ivText || !tagText || !ciphertextText) {
    throw new Error('Stored admin TOTP secret has an invalid format.');
  }
  const decipher = createDecipheriv(
    ALGORITHM,
    encryptionKey(key),
    Buffer.from(ivText, 'base64url'),
  );
  decipher.setAuthTag(Buffer.from(tagText, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextText, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
}

/** Creates a new authenticator secret for admin provisioning. */
export function generateTotpSecret(): string {
  return authenticator.generateSecret();
}

/** Returns the provisioning URI for a newly-created admin secret. */
export function totpProvisioningUri(email: string, secret: string): string {
  return authenticator.keyuri(email, 'Stage Pass', secret);
}

/** Verifies a six-digit TOTP code against an admin secret. */
export function verifyTotpCode(code: string, secret: string): boolean {
  return authenticator.check(code, secret);
}
