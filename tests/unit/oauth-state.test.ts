import { createOAuthState, parseOAuthState } from "@/lib/google/oauth-state";

describe("OAuth state helpers", () => {
  it("creates valid state with a 32-byte hex nonce and decodes nextPath", () => {
    const nextPath = "/dashboard/settings?tab=connected";
    const { state, nonce } = createOAuthState(nextPath);

    // 32 bytes in hex = 64 characters
    expect(nonce).toHaveLength(64);
    expect(/^[0-9a-f]{64}$/.test(nonce)).toBe(true);
    expect(state.startsWith(`${nonce}.`)).toBe(true);

    const result = parseOAuthState(state, nonce);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.nextPath).toBe(nextPath);
    }
  });

  it("defaults to '/' when no nextPath is provided", () => {
    const { state, nonce } = createOAuthState();
    const result = parseOAuthState(state, nonce);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.nextPath).toBe("/");
    }
  });

  it("fails verification when nonce is tampered with", () => {
    const { state, nonce } = createOAuthState("/dashboard");

    // Tampered expectedNonce (same length)
    const tamperedExpectedNonce =
      nonce.slice(0, 63) + (nonce[63] === "a" ? "b" : "a");
    expect(parseOAuthState(state, tamperedExpectedNonce).ok).toBe(false);

    // Tampered stateNonce
    const tamperedState =
      (state[0] === "a" ? "b" : "a") + state.slice(1);
    expect(parseOAuthState(tamperedState, nonce).ok).toBe(false);
  });

  it("fails verification when cookie / expected nonce is missing", () => {
    const { state } = createOAuthState("/dashboard");

    expect(parseOAuthState(state, undefined).ok).toBe(false);
    expect(parseOAuthState(state, null).ok).toBe(false);
    expect(parseOAuthState(state, "").ok).toBe(false);
  });

  it("fails verification on malformed state", () => {
    const { nonce } = createOAuthState("/dashboard");

    // Missing state
    expect(parseOAuthState(undefined, nonce).ok).toBe(false);
    expect(parseOAuthState(null, nonce).ok).toBe(false);
    expect(parseOAuthState("", nonce).ok).toBe(false);

    // No dot separator
    expect(parseOAuthState(nonce, nonce).ok).toBe(false);

    // Multiple dots
    expect(parseOAuthState(`${nonce}.part1.part2`, nonce).ok).toBe(false);

    // Empty components
    expect(parseOAuthState(`.${nonce}`, nonce).ok).toBe(false);
    expect(parseOAuthState(`${nonce}.`, nonce).ok).toBe(false);

    // Mismatched nonce length
    expect(parseOAuthState(`shortnonce.L2Rhc2hib2FyZA`, nonce).ok).toBe(false);
  });
});
