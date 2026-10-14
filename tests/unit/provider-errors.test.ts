import { describe, expect, it } from "@jest/globals";
import { isProviderAuthError } from "@/lib/inngest/utils/provider-errors";

/**
 * The embeddings job aborts its run on a credentials error instead of reading
 * up to 1,000 review rows an hour only to fail on each. Misclassifying a
 * transient error as auth would stop embeddings for good; missing an auth
 * error keeps the hourly waste going.
 */

describe("isProviderAuthError", () => {
  it("matches HTTP 401 and 403 on statusCode or status", () => {
    expect(isProviderAuthError({ statusCode: 401 })).toBe(true);
    expect(isProviderAuthError({ status: 403 })).toBe(true);
  });

  it("matches credential wording in the message", () => {
    expect(isProviderAuthError(new Error("Invalid API key provided"))).toBe(
      true,
    );
    expect(
      isProviderAuthError(new Error("Project denied access to the model")),
    ).toBe(true);
    expect(isProviderAuthError(new Error("PERMISSION_DENIED"))).toBe(true);
  });

  it("walks the AI SDK RetryError lastError and a nested cause", () => {
    const inner = Object.assign(new Error("boom"), { statusCode: 401 });
    expect(isProviderAuthError({ lastError: inner })).toBe(true);
    expect(isProviderAuthError({ cause: { cause: inner } })).toBe(true);
  });

  it("ignores rate limits, timeouts and server errors", () => {
    expect(isProviderAuthError({ statusCode: 429 })).toBe(false);
    expect(isProviderAuthError(new Error("fetch failed"))).toBe(false);
    expect(isProviderAuthError({ status: 500 })).toBe(false);
  });

  it("ignores non-object values and stops after a few levels", () => {
    expect(isProviderAuthError(null)).toBe(false);
    expect(isProviderAuthError("401")).toBe(false);
    const deep = {
      cause: { cause: { cause: { cause: { cause: { statusCode: 401 } } } } },
    };
    expect(isProviderAuthError(deep)).toBe(false);
  });
});
