import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { authorizeToolInput } from "@/lib/ai/tools/access";
import { mockDb } from "../setup";

describe("authorizeToolInput", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDb.select.mockReturnThis();
    mockDb.from.mockReturnThis();
    mockDb.innerJoin.mockReturnThis();
    mockDb.where.mockReturnThis();
    mockDb.limit.mockResolvedValue([]);
  });

  it("allows owned location IDs", async () => {
    mockDb.limit.mockResolvedValueOnce([{ id: "loc-1" }]);

    await expect(
      authorizeToolInput({
        userId: "user-1",
        activeLocationId: "loc-1",
        input: { locationId: "loc-1" },
      }),
    ).resolves.toEqual({ locationId: "loc-1" });
  });

  it("rejects tool access outside the current location", async () => {
    mockDb.limit.mockResolvedValueOnce([{ id: "loc-2" }]);

    await expect(
      authorizeToolInput({
        userId: "user-1",
        activeLocationId: "loc-1",
        input: { locationId: "loc-2" },
      }),
    ).rejects.toThrow("Tool access denied outside the current location");
  });

  it("rejects mismatched review and location inputs", async () => {
    mockDb.limit
      .mockResolvedValueOnce([{ id: "loc-1" }])
      .mockResolvedValueOnce([{ locationId: "loc-2" }]);

    await expect(
      authorizeToolInput({
        userId: "user-1",
        input: { locationId: "loc-1", reviewId: "review-1" },
      }),
    ).rejects.toThrow("Tool input does not match the review location");
  });

  it("rejects mismatched pattern and location inputs", async () => {
    mockDb.limit
      .mockResolvedValueOnce([{ id: "loc-1" }])
      .mockResolvedValueOnce([{ locationId: "loc-2" }]);

    await expect(
      authorizeToolInput({
        userId: "user-1",
        input: { locationId: "loc-1", patternId: "pattern-1" },
      }),
    ).rejects.toThrow("Tool input does not match the pattern location");
  });
});
