import crypto from "node:crypto";

export type ParseOAuthStateResult =
  | { ok: true; nextPath: string }
  | { ok: false };

/**
 * Creates an OAuth state parameter combining a 32-byte random hex nonce
 * and a base64url-encoded redirect path.
 */
export function createOAuthState(nextPath: string = "/"): {
  state: string;
  nonce: string;
} {
  const nonce = crypto.randomBytes(32).toString("hex");
  const path = (nextPath ?? "").trim() !== "" ? nextPath : "/";
  const base64UrlPath = Buffer.from(path, "utf8").toString("base64url");
  const state = `${nonce}.${base64UrlPath}`;

  return { state, nonce };
}

/**
 * Parses and validates an OAuth state string against the expected nonce stored in the cookie.
 * Performs constant-time comparison to prevent timing attacks.
 */
export function parseOAuthState(
  state?: string | null,
  expectedNonce?: string | null,
): ParseOAuthStateResult {
  if (!state || !expectedNonce) {
    return { ok: false };
  }

  const parts = state.split(".");
  if (parts.length !== 2) {
    return { ok: false };
  }

  const [stateNonce, encodedPath] = parts;
  if (!stateNonce || !encodedPath) {
    return { ok: false };
  }

  const stateNonceBuf = Buffer.from(stateNonce, "utf8");
  const expectedNonceBuf = Buffer.from(expectedNonce, "utf8");

  if (
    stateNonceBuf.length === 0 ||
    stateNonceBuf.length !== expectedNonceBuf.length
  ) {
    return { ok: false };
  }

  if (!crypto.timingSafeEqual(stateNonceBuf, expectedNonceBuf)) {
    return { ok: false };
  }

  try {
    const nextPath = Buffer.from(encodedPath, "base64url").toString("utf8");
    if (!nextPath) {
      return { ok: false };
    }
    return { ok: true, nextPath };
  } catch {
    return { ok: false };
  }
}
