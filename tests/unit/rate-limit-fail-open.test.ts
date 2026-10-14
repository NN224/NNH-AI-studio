import { describe, expect, it, jest, beforeEach } from "@jest/globals";

/**
 * Regression guard for the outage this replaced.
 *
 * The configured Upstash instance was deleted and its hostname stopped
 * resolving. checkRateLimit let the resulting fetch error propagate, so every
 * caller 500'd — sign-in, sign-up, the assistant, the public widget and the
 * embeddings endpoint all went down together, and the embeddings endpoint
 * being down is why no review ever got an embedding.
 *
 * Rate limiting sits on top of auth; it is not auth. When its backend is
 * unreachable the request must proceed with a logged warning, and since
 * 2026-10-14 a per-process in-memory window still enforces the same limit.
 */

const limitMock = jest.fn<() => Promise<unknown>>();
const logErrorMock = jest.fn();

jest.mock("@upstash/ratelimit", () => ({
  Ratelimit: Object.assign(
    jest.fn().mockImplementation(() => ({ limit: limitMock })),
    { slidingWindow: jest.fn() },
  ),
}));

jest.mock("@upstash/redis", () => ({
  Redis: jest.fn().mockImplementation(() => ({})),
}));

jest.mock("@/lib/logger", () => ({
  logError: (...args: unknown[]) => logErrorMock(...args),
  logWarn: jest.fn(),
  logInfo: jest.fn(),
}));

process.env.UPSTASH_REDIS_REST_URL = "https://example.invalid";
process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";

describe("rate limiting when the backend is unreachable", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  it("allows the request through instead of throwing", async () => {
    // Arrange
    limitMock.mockRejectedValue(new TypeError("fetch failed"));
    const { applyRateLimit } = await import("@/lib/rate-limit");

    // Act
    const result = await applyRateLimit("1.2.3.4", "public");

    // Assert — null means "not rate limited, continue"
    expect(result).toBeNull();
  });

  it("logs the failure so a dead backend is visible", async () => {
    // Arrange
    limitMock.mockRejectedValue(new TypeError("fetch failed"));
    const { applyRateLimit } = await import("@/lib/rate-limit");

    // Act
    await applyRateLimit("1.2.3.4", "public");

    // Assert
    expect(logErrorMock).toHaveBeenCalledWith(
      expect.stringContaining("Backend unreachable"),
      expect.anything(),
      expect.objectContaining({ type: "public" }),
    );
  });

  it("does not throw from the throwing variant either", async () => {
    // Arrange
    limitMock.mockRejectedValue(new TypeError("fetch failed"));
    const { checkRateLimitOrThrow } = await import("@/lib/rate-limit");

    // Act + Assert
    await expect(
      checkRateLimitOrThrow("1.2.3.4", "public"),
    ).resolves.toBeUndefined();
  });

  it("still enforces the limit in memory when the backend is unreachable", async () => {
    // Arrange — "widget" allows 15 per minute
    limitMock.mockRejectedValue(new TypeError("fetch failed"));
    const { applyRateLimit } = await import("@/lib/rate-limit");

    // Act — 15 allowed, the 16th must be refused
    const allowed = await Promise.all(
      Array.from({ length: 15 }, () => applyRateLimit("9.9.9.9", "widget")),
    );
    const refused = await applyRateLimit("9.9.9.9", "widget");

    // Assert
    expect(allowed.every((r) => r === null)).toBe(true);
    expect(refused?.status).toBe(429);
  });

  it("still blocks when the backend is healthy and the limit is exceeded", async () => {
    // Arrange
    limitMock.mockResolvedValue({
      success: false,
      limit: 10,
      remaining: 0,
      reset: Date.now() + 60_000,
    });
    const { applyRateLimit } = await import("@/lib/rate-limit");

    // Act
    const result = await applyRateLimit("1.2.3.4", "public");

    // Assert — a real 429, not a pass-through
    expect(result).not.toBeNull();
    expect(result?.status).toBe(429);
  });

  it("allows the request when the backend is healthy and under the limit", async () => {
    // Arrange
    limitMock.mockResolvedValue({
      success: true,
      limit: 10,
      remaining: 9,
      reset: Date.now() + 60_000,
    });
    const { applyRateLimit } = await import("@/lib/rate-limit");

    // Act
    const result = await applyRateLimit("1.2.3.4", "public");

    // Assert
    expect(result).toBeNull();
  });
});
