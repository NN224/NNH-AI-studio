import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { z } from "zod";

type Row = Record<string, unknown>;
const mockRows = jest.fn<() => Promise<Row[]>>();

jest.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: { id: "user-1" } }, error: null }),
    },
  }),
}));
jest.mock("@/lib/db", () => ({
  db: {
    select: () => ({ from: () => ({ where: () => ({ limit: mockRows }) }) }),
  },
}));

const location = (isLiveOnGoogle: boolean): Row => ({
  accountId: "acc-1",
  isLiveOnGoogle,
});
const owner = (profileId: string): Row => ({ profileId });

const load = async (options?: { allowNotLive: boolean }) => {
  const { createSafeAction } = await import("@/lib/safe-action");
  const action = createSafeAction(
    z.object({ locationId: z.string() }),
    async (input, ctx) => {
      if (
        (await ctx.helpers.verifyLocationOwnership(
          input.locationId,
          options,
        )) !== true
      ) {
        throw new Error("Location not found or unauthorized");
      }
      return "wrote to Google";
    },
  );
  return action;
};

describe("verifyLocationOwnership refuses locations not live on Google", () => {
  beforeEach(() => {
    mockRows.mockReset();
  });

  it("refuses the owner's location that is not live, with the verification message", async () => {
    mockRows
      .mockResolvedValueOnce([location(false)])
      .mockResolvedValueOnce([owner("user-1")]);
    const result = await (await load())({ locationId: "loc-1" });

    expect(result.success).toBe(false);
    expect(result.error).toBe(
      "This profile needs verification on Google before it can be managed here.",
    );
  });

  it("lets the owner act on a live location", async () => {
    mockRows
      .mockResolvedValueOnce([location(true)])
      .mockResolvedValueOnce([owner("user-1")]);
    const result = await (await load())({ locationId: "loc-1" });

    expect(result).toMatchObject({ success: true, data: "wrote to Google" });
  });

  it("does not reveal the status of someone else's location", async () => {
    mockRows
      .mockResolvedValueOnce([location(false)])
      .mockResolvedValueOnce([owner("someone-else")]);
    const result = await (await load())({ locationId: "loc-1" });

    expect(result.error).toBe("Location not found or unauthorized");
  });

  it("lets the owner remove a location that is not live, and only the owner", async () => {
    mockRows
      .mockResolvedValueOnce([location(false)])
      .mockResolvedValueOnce([owner("user-1")]);
    const mine = await (
      await load({ allowNotLive: true })
    )({
      locationId: "loc-1",
    });
    expect(mine.success).toBe(true);

    mockRows
      .mockResolvedValueOnce([location(false)])
      .mockResolvedValueOnce([owner("someone-else")]);
    const theirs = await (
      await load({ allowNotLive: true })
    )({
      locationId: "loc-1",
    });
    expect(theirs.success).toBe(false);
  });
});
