import { describe, it, expect, jest } from "@jest/globals";
import { getValidAccessToken } from "@/lib/google/api-client";

jest.mock("@/lib/db", () => ({
  db: {
    select: jest.fn().mockReturnThis(),
    from: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    limit: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  },
}));

describe("getValidAccessToken security", () => {
  it("returns null without refreshing when account status is 'disconnected'", async () => {
    const token = await getValidAccessToken({
      id: "acc_123",
      accessToken: "old_token",
      refreshToken: "refresh_123",
      tokenExpiresAt: new Date(Date.now() - 10000), // expired
      status: "disconnected",
    });

    expect(token).toBeNull();
  });
});
