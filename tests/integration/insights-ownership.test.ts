import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { deleteKeyword } from "@/app/actions/keywords";
import { removeCompetitor } from "@/app/actions/competitors";
import { mockDb } from "../setup";

describe("Insights Actions - Ownership Enforcement", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDb.select.mockReturnThis();
    mockDb.from.mockReturnThis();
    mockDb.where.mockReturnThis();
    mockDb.limit.mockResolvedValue([]);
  });

  it("rejects keyword deletion when the keyword does not belong to the selected location", async () => {
    mockDb.limit
      .mockResolvedValueOnce([{ accountId: "account-1" }])
      .mockResolvedValueOnce([{ profileId: "test-user-id" }])
      .mockResolvedValueOnce([]);

    const result = await deleteKeyword({
      keywordId: "11111111-1111-4111-8111-111111111111",
      locationId: "550e8400-e29b-41d4-a716-446655440000",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Keyword not found for this location");
  });

  it("rejects competitor removal when the competitor does not belong to the selected location", async () => {
    mockDb.limit
      .mockResolvedValueOnce([{ accountId: "account-1" }])
      .mockResolvedValueOnce([{ profileId: "test-user-id" }])
      .mockResolvedValueOnce([]);

    const result = await removeCompetitor({
      trackingId: "22222222-2222-4222-8222-222222222222",
      locationId: "550e8400-e29b-41d4-a716-446655440000",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Competitor not found for this location");
  });
});
