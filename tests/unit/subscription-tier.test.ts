import { describe, expect, it, jest, beforeEach } from "@jest/globals";

/**
 * The subscription tier was read three times per page load — once each by the
 * overview, reviews and profile pages — and every read was a separate HTTPS
 * round trip to Supabase's REST API, on top of a separate auth round trip to
 * learn the user id. With the app and the database on different continents
 * that is the most expensive way to fetch one enum value.
 *
 * These lock in the two properties that make the replacement worth having:
 * it reads through the existing database connection, and repeated calls in
 * one request cost one query.
 */

const limitMock = jest.fn<() => Promise<Array<{ tier: string }>>>();
const getCachedAuthMock = jest.fn<() => Promise<unknown>>();

jest.mock("@/lib/db", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({ limit: limitMock }),
      }),
    }),
  },
}));

jest.mock("@/lib/auth/cached-auth", () => ({
  getCachedAuth: () => getCachedAuthMock(),
}));

const AUTHENTICATED = {
  user: { id: "user-1" },
  userId: "user-1",
  isAuthenticated: true,
};

describe("subscription tier", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  it("returns the stored tier", async () => {
    // Arrange
    getCachedAuthMock.mockResolvedValue(AUTHENTICATED);
    limitMock.mockResolvedValue([{ tier: "pro" }]);
    const { getSubscriptionTier } = await import("@/app/data/subscription");

    // Act
    const tier = await getSubscriptionTier();

    // Assert
    expect(tier).toBe("pro");
  });

  it("falls back to free rather than throwing when no profile row exists", async () => {
    // Arrange
    getCachedAuthMock.mockResolvedValue(AUTHENTICATED);
    limitMock.mockResolvedValue([]);
    const { getSubscriptionTier } = await import("@/app/data/subscription");

    // Act + Assert — a missing row must not gate the page behind an error
    await expect(getSubscriptionTier()).resolves.toBe("free");
  });

  it("treats an unauthenticated request as free without querying at all", async () => {
    // Arrange
    getCachedAuthMock.mockResolvedValue({
      user: null,
      userId: null,
      isAuthenticated: false,
    });
    const { getSubscriptionTier } = await import("@/app/data/subscription");

    // Act
    const tier = await getSubscriptionTier();

    // Assert
    expect(tier).toBe("free");
    expect(limitMock).not.toHaveBeenCalled();
  });

  it("reads the tier with a single query", async () => {
    // Arrange — the old code spent one auth round trip plus one REST call per
    // page. Deduplication across call sites comes from React's cache() and
    // needs a real request scope, so it is not observable here; what is
    // testable is that one call does not fan out on its own.
    getCachedAuthMock.mockResolvedValue(AUTHENTICATED);
    limitMock.mockResolvedValue([{ tier: "starter" }]);
    const { getSubscriptionTier } = await import("@/app/data/subscription");

    // Act
    const tier = await getSubscriptionTier();

    // Assert
    expect(tier).toBe("starter");
    expect(limitMock).toHaveBeenCalledTimes(1);
  });

  it("derives AI access without a second query of its own", async () => {
    // Arrange
    getCachedAuthMock.mockResolvedValue(AUTHENTICATED);
    limitMock.mockResolvedValue([{ tier: "pro" }]);
    const { canUseAI } = await import("@/app/data/subscription");

    // Act
    await canUseAI();

    // Assert — the gate reuses the tier read rather than fetching again
    expect(limitMock).toHaveBeenCalledTimes(1);
  });

  it("grants basic AI (analysis and drafts) on the free tier since 2026-10-19", async () => {
    // Arrange
    getCachedAuthMock.mockResolvedValue(AUTHENTICATED);
    limitMock.mockResolvedValue([{ tier: "free" }]);
    const { canUseAI } = await import("@/app/data/subscription");

    // Act + Assert
    await expect(canUseAI()).resolves.toBe(true);
  });

  it("grants AI access on a paid tier", async () => {
    // Arrange
    getCachedAuthMock.mockResolvedValue(AUTHENTICATED);
    limitMock.mockResolvedValue([{ tier: "agency" }]);
    const { canUseAI } = await import("@/app/data/subscription");

    // Act + Assert
    await expect(canUseAI()).resolves.toBe(true);
  });
});
