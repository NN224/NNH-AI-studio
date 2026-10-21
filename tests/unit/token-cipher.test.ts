import crypto from "node:crypto";
import {
  encryptToken,
  decryptToken,
  isEncryptedToken,
  resetTokenCipherWarningForTesting,
  GOOGLE_TOKEN_ENCRYPTION_KEY_ENV,
  ENCRYPTED_TOKEN_PREFIX,
} from "@/lib/crypto/token-cipher";

describe("Token Cipher (lib/crypto/token-cipher)", () => {
  const originalEnvKey = process.env[GOOGLE_TOKEN_ENCRYPTION_KEY_ENV];

  // Exactly 32 bytes base64-encoded keys
  const validKeyA = crypto.randomBytes(32).toString("base64");
  const validKeyB = crypto.randomBytes(32).toString("base64");

  beforeEach(() => {
    process.env[GOOGLE_TOKEN_ENCRYPTION_KEY_ENV] = validKeyA;
    resetTokenCipherWarningForTesting();
  });

  afterEach(() => {
    if (originalEnvKey !== undefined) {
      process.env[GOOGLE_TOKEN_ENCRYPTION_KEY_ENV] = originalEnvKey;
    } else {
      delete process.env[GOOGLE_TOKEN_ENCRYPTION_KEY_ENV];
    }
    resetTokenCipherWarningForTesting();
    jest.restoreAllMocks();
  });

  describe("Round-trip encryption and decryption", () => {
    it("encrypts and decrypts OAuth access tokens successfully", () => {
      const plainToken = "ya29.a0AfH6SMB_sample_google_access_token_123456789";
      const encrypted = encryptToken(plainToken);

      expect(encrypted).not.toBe(plainToken);
      expect(encrypted.startsWith(ENCRYPTED_TOKEN_PREFIX)).toBe(true);
      expect(isEncryptedToken(encrypted)).toBe(true);

      const decrypted = decryptToken(encrypted);
      expect(decrypted).toBe(plainToken);
    });

    it("encrypts and decrypts long refresh tokens with unicode characters", () => {
      const plainToken = "1//04_long_refresh_token_with_symbols!@#$%^&*()_+~`{}|:<>?_مرحبا";
      const encrypted = encryptToken(plainToken);

      expect(isEncryptedToken(encrypted)).toBe(true);
      expect(decryptToken(encrypted)).toBe(plainToken);
    });
  });

  describe("Legacy plaintext passthrough", () => {
    it("returns legacy plaintext tokens untouched on decrypt", () => {
      const legacyToken = "ya29.legacy_unencrypted_google_access_token";
      expect(isEncryptedToken(legacyToken)).toBe(false);

      const result = decryptToken(legacyToken);
      expect(result).toBe(legacyToken);
    });
  });

  describe("Empty and null passthrough", () => {
    it("passes empty string through untouched for both encrypt and decrypt", () => {
      expect(encryptToken("")).toBe("");
      expect(decryptToken("")).toBe("");
      expect(isEncryptedToken("")).toBe(false);
    });

    it("passes null and undefined through untouched", () => {
      expect(encryptToken(null)).toBeNull();
      expect(decryptToken(null)).toBeNull();
      expect(encryptToken(undefined)).toBeUndefined();
      expect(decryptToken(undefined)).toBeUndefined();
      expect(isEncryptedToken(null)).toBe(false);
      expect(isEncryptedToken(undefined)).toBe(false);
    });
  });

  describe("Fresh IV per call", () => {
    it("produces different ciphertexts for identical plaintext inputs", () => {
      const token = "ya29.identical_token_input";
      const encrypted1 = encryptToken(token);
      const encrypted2 = encryptToken(token);

      expect(encrypted1).not.toBe(encrypted2);
      expect(decryptToken(encrypted1)).toBe(token);
      expect(decryptToken(encrypted2)).toBe(token);
    });
  });

  describe("Tamper detection", () => {
    it("throws an error when the ciphertext payload is altered", () => {
      const token = "ya29.valid_token_to_tamper";
      const encrypted = encryptToken(token);
      const rawPayload = Buffer.from(
        encrypted.slice(ENCRYPTED_TOKEN_PREFIX.length),
        "base64url",
      );

      // Flip a bit in the ciphertext section
      rawPayload[rawPayload.length - 1] ^= 0x01;
      const tampered = `${ENCRYPTED_TOKEN_PREFIX}${rawPayload.toString("base64url")}`;

      expect(() => decryptToken(tampered)).toThrow(/authentication failed/i);
    });

    it("throws an error when the auth tag is altered", () => {
      const token = "ya29.valid_token_to_tamper_tag";
      const encrypted = encryptToken(token);
      const rawPayload = Buffer.from(
        encrypted.slice(ENCRYPTED_TOKEN_PREFIX.length),
        "base64url",
      );

      // Auth tag is bytes 12..27
      rawPayload[15] ^= 0xff;
      const tampered = `${ENCRYPTED_TOKEN_PREFIX}${rawPayload.toString("base64url")}`;

      expect(() => decryptToken(tampered)).toThrow(/authentication failed/i);
    });

    it("throws an error when the encrypted payload is too short", () => {
      const shortPayload = Buffer.alloc(10, 0).toString("base64url");
      const malformed = `${ENCRYPTED_TOKEN_PREFIX}${shortPayload}`;

      expect(() => decryptToken(malformed)).toThrow(/too short/i);
    });
  });

  describe("Wrong key error", () => {
    it("fails decryption when a different valid key is used", () => {
      const token = "ya29.token_for_cross_key_test";
      const encrypted = encryptToken(token);

      // Switch to a different key
      process.env[GOOGLE_TOKEN_ENCRYPTION_KEY_ENV] = validKeyB;

      expect(() => decryptToken(encrypted)).toThrow(/authentication failed/i);
    });
  });

  describe("Missing key behaviour", () => {
    beforeEach(() => {
      delete process.env[GOOGLE_TOKEN_ENCRYPTION_KEY_ENV];
      resetTokenCipherWarningForTesting();
    });

    it("returns plaintext and logs a warning once when encrypting without a key", () => {
      const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});

      const token1 = "ya29.token_written_without_key_1";
      const result1 = encryptToken(token1);
      expect(result1).toBe(token1);
      expect(warnSpy).toHaveBeenCalledTimes(1);

      // Second call should return plaintext without logging again
      const token2 = "ya29.token_written_without_key_2";
      const result2 = encryptToken(token2);
      expect(result2).toBe(token2);
      expect(warnSpy).toHaveBeenCalledTimes(1);
    });

    it("allows legacy plaintext decryption even when key is missing", () => {
      const legacyToken = "ya29.legacy_plaintext_token";
      expect(decryptToken(legacyToken)).toBe(legacyToken);
    });

    it("throws when attempting to decrypt an encrypted token without a key", () => {
      const fakeEncrypted = `${ENCRYPTED_TOKEN_PREFIX}dGVzdHBheWxvYWQ`;
      expect(() => decryptToken(fakeEncrypted)).toThrow(
        /GOOGLE_TOKEN_ENCRYPTION_KEY is not configured/i,
      );
    });
  });

  describe("Key validation", () => {
    it("throws on encrypt when key is not 32 bytes", () => {
      // 16 bytes base64
      process.env[GOOGLE_TOKEN_ENCRYPTION_KEY_ENV] =
        crypto.randomBytes(16).toString("base64");

      expect(() => encryptToken("token")).toThrow(
        /expected exactly 32 bytes/i,
      );
    });

    it("throws on encrypt when key has invalid characters", () => {
      process.env[GOOGLE_TOKEN_ENCRYPTION_KEY_ENV] = "invalid_not_base64_!@#$%^";

      expect(() => encryptToken("token")).toThrow(
        /valid base64-encoded string/i,
      );
    });

    it("throws on decrypt when key is invalid", () => {
      process.env[GOOGLE_TOKEN_ENCRYPTION_KEY_ENV] = "too-short";
      const fakeEncrypted = `${ENCRYPTED_TOKEN_PREFIX}dGVzdHBheWxvYWQ`;

      expect(() => decryptToken(fakeEncrypted)).toThrow(
        /Invalid GOOGLE_TOKEN_ENCRYPTION_KEY/i,
      );
    });
  });
});
