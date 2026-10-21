import crypto from "node:crypto";

export const GOOGLE_TOKEN_ENCRYPTION_KEY_ENV = "GOOGLE_TOKEN_ENCRYPTION_KEY";
export const ENCRYPTED_TOKEN_PREFIX = "enc:v1:";

const IV_LENGTH = 12; // 96 bits for AES-GCM
const AUTH_TAG_LENGTH = 16; // 128 bits auth tag
const MIN_PAYLOAD_LENGTH = IV_LENGTH + AUTH_TAG_LENGTH; // 28 bytes

let hasLoggedMissingKeyWarning = false;

/**
 * Resets the missing key warning flag (useful for testing).
 */
export function resetTokenCipherWarningForTesting(): void {
  hasLoggedMissingKeyWarning = false;
}

/**
 * Validates and retrieves the 32-byte encryption key from the environment.
 * Returns null if the environment variable is not configured.
 * Throws a descriptive error if configured with an invalid key.
 */
function getEncryptionKey(): Buffer | null {
  const rawKey = process.env[GOOGLE_TOKEN_ENCRYPTION_KEY_ENV];
  if (rawKey === undefined || rawKey === null || rawKey === "") {
    return null;
  }

  const trimmed = rawKey.trim();
  if (trimmed === "") {
    return null;
  }

  const normalized = trimmed.replace(/-/g, "+").replace(/_/g, "/");
  const isBase64 = /^[A-Za-z0-9+/]+={0,2}$/.test(normalized);
  if (!isBase64) {
    throw new Error(
      `Invalid ${GOOGLE_TOKEN_ENCRYPTION_KEY_ENV}: key must be a valid base64-encoded string representing exactly 32 bytes.`,
    );
  }

  const keyBuffer = Buffer.from(normalized, "base64");
  if (keyBuffer.length !== 32) {
    throw new Error(
      `Invalid ${GOOGLE_TOKEN_ENCRYPTION_KEY_ENV}: decoded key length is ${keyBuffer.length} bytes, expected exactly 32 bytes.`,
    );
  }

  return keyBuffer;
}

/**
 * Checks whether a given string is an encrypted token.
 */
export function isEncryptedToken(value: unknown): value is string {
  return typeof value === "string" && value.startsWith(ENCRYPTED_TOKEN_PREFIX);
}

/**
 * Encrypts a token using AES-256-GCM.
 * Format: `enc:v1:` + base64url(iv[12] | authTag[16] | ciphertext)
 * Empty strings, null, and undefined pass through untouched.
 * If the encryption key is missing, returns plaintext and logs a warning once.
 */
export function encryptToken(plain: string): string;
export function encryptToken(plain: null): null;
export function encryptToken(plain: undefined): undefined;
export function encryptToken(plain: string | null): string | null;
export function encryptToken(plain: string | null | undefined): string | null | undefined;
export function encryptToken(
  plain: string | null | undefined,
): string | null | undefined {
  if (plain === null || plain === undefined || plain === "") {
    return plain;
  }

  const key = getEncryptionKey();
  if (key === null) {
    if (!hasLoggedMissingKeyWarning) {
      hasLoggedMissingKeyWarning = true;
      console.warn(
        `Warning: ${GOOGLE_TOKEN_ENCRYPTION_KEY_ENV} is not configured. Google OAuth tokens will be stored as unencrypted plaintext.`,
      );
    }
    return plain;
  }

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plain, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  const payload = Buffer.concat([iv, authTag, ciphertext]);
  return `${ENCRYPTED_TOKEN_PREFIX}${payload.toString("base64url")}`;
}

/**
 * Decrypts an encrypted token.
 * Plaintext legacy tokens (not starting with `enc:v1:`) return unchanged.
 * Empty strings, null, and undefined pass through untouched.
 * Throws if the key is missing when decrypting an encrypted token,
 * or if decryption/authentication fails.
 */
export function decryptToken(value: string): string;
export function decryptToken(value: null): null;
export function decryptToken(value: undefined): undefined;
export function decryptToken(value: string | null): string | null;
export function decryptToken(value: string | null | undefined): string | null | undefined;
export function decryptToken(
  value: string | null | undefined,
): string | null | undefined {
  if (value === null || value === undefined || value === "") {
    return value;
  }

  if (!isEncryptedToken(value)) {
    return value;
  }

  const key = getEncryptionKey();
  if (key === null) {
    throw new Error(
      `Cannot decrypt token: ${GOOGLE_TOKEN_ENCRYPTION_KEY_ENV} is not configured.`,
    );
  }

  const encodedPayload = value.slice(ENCRYPTED_TOKEN_PREFIX.length);
  const payload = Buffer.from(encodedPayload, "base64url");
  if (payload.length < MIN_PAYLOAD_LENGTH) {
    throw new Error(
      "Invalid encrypted token: payload is too short or corrupted.",
    );
  }

  const iv = payload.subarray(0, IV_LENGTH);
  const authTag = payload.subarray(IV_LENGTH, MIN_PAYLOAD_LENGTH);
  const ciphertext = payload.subarray(MIN_PAYLOAD_LENGTH);

  try {
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    throw new Error(
      "Failed to decrypt token: authentication failed (tampered data or incorrect encryption key).",
    );
  }
}
