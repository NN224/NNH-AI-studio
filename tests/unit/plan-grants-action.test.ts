import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import type { z } from "zod";

interface Target {
  id: string;
  stripeSubscriptionId: string | null;
  manualPlanUntil: Date | null;
}

const mockLimit = jest.fn<() => Promise<Target[]>>();
const mockSet = jest.fn<(values: Record<string, unknown>) => unknown>();
const mockReturning = jest.fn<() => Promise<{ id: string }[]>>();
// Revoke awaits `.where()`; grant chains `.returning()` to see what was written.
const mockUpdateWhere = jest.fn(() =>
  Object.assign(Promise.resolve(), { returning: mockReturning }),
);
const mockRebalance = jest.fn<(profileId: string) => Promise<unknown>>();
const mockCtx = {
  user: { email: "admin@nnh.ae" as string | null },
  db: {
    select: () => ({ from: () => ({ where: () => ({ limit: mockLimit }) }) }),
    update: () => ({
      set: (values: Record<string, unknown>) => {
        mockSet(values);
        return { where: mockUpdateWhere };
      },
    }),
  },
};

// Runs the handler with a controlled ctx; the real wrapper needs Supabase auth.
jest.mock("@/lib/safe-action", () => ({
  createSafeAction:
    (
      schema: z.ZodTypeAny,
      handler: (input: unknown, ctx: typeof mockCtx) => Promise<unknown>,
    ) =>
    async (input: unknown) => {
      const parsed = schema.safeParse(input);
      if (!parsed.success) return { success: false, error: "Invalid input" };
      try {
        return { success: true, data: await handler(parsed.data, mockCtx) };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
}));
jest.mock("@/lib/locations/pause", () => ({
  rebalancePausedLocations: mockRebalance,
}));

type Actions = typeof import("@/app/actions/owner/plan-grants");
let grantPlanAction: Actions["grantPlanAction"];
let revokePlanAction: Actions["revokePlanAction"];

const profileId = "7d1f3c2a-4b5e-4f60-8a71-9b2c3d4e5f60";
const until = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
const free: Target = {
  id: profileId,
  stripeSubscriptionId: null,
  manualPlanUntil: null,
};

describe("owner plan grants", () => {
  beforeAll(async () => {
    ({ grantPlanAction, revokePlanAction } =
      await import("@/app/actions/owner/plan-grants"));
  });

  beforeEach(() => {
    mockCtx.user.email = "admin@nnh.ae";
    mockLimit.mockReset().mockResolvedValue([free]);
    mockSet.mockReset();
    mockUpdateWhere.mockClear();
    mockReturning.mockReset().mockResolvedValue([{ id: profileId }]);
    mockRebalance.mockReset().mockResolvedValue({ paused: 0, resumed: 0 });
  });

  it("refuses a non-owner", async () => {
    mockCtx.user.email = "someone@example.com";
    const result = await grantPlanAction({
      profileId,
      plan: "pro",
      locations: 5,
      until,
    });
    expect(result.success).toBe(false);
    expect(mockSet).not.toHaveBeenCalled();
  });

  it("fails when a Stripe checkout won the race and nothing was written", async () => {
    mockReturning.mockResolvedValue([]);
    const result = await grantPlanAction({
      profileId,
      plan: "pro",
      locations: 5,
      until,
    });
    expect(result.success).toBe(false);
    expect(mockRebalance).not.toHaveBeenCalled();
  });

  it("refuses an account that pays through Stripe", async () => {
    mockLimit.mockResolvedValue([{ ...free, stripeSubscriptionId: "sub_1" }]);
    const result = await grantPlanAction({ profileId, plan: "agency", until });
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Stripe/);
    expect(mockSet).not.toHaveBeenCalled();
  });

  it("writes pro with its locations and the end date", async () => {
    const result = await grantPlanAction({
      profileId,
      plan: "pro",
      locations: 7,
      until,
    });
    expect(result.success).toBe(true);
    expect(mockSet).toHaveBeenCalledWith(
      expect.objectContaining({
        subscriptionTier: "pro",
        paidLocations: 7,
        manualPlanUntil: new Date(`${until}T23:59:59.999Z`),
        updatedAt: expect.any(Date),
      }),
    );
    expect(mockRebalance).toHaveBeenCalledWith(profileId);
  });

  it("writes agency with 0 locations", async () => {
    await grantPlanAction({ profileId, plan: "agency", locations: 9, until });
    expect(mockSet).toHaveBeenCalledWith(
      expect.objectContaining({ subscriptionTier: "agency", paidLocations: 0 }),
    );
  });

  it("revokes a manual grant back to free", async () => {
    mockLimit.mockResolvedValue([
      { ...free, manualPlanUntil: new Date(`${until}T23:59:59.999Z`) },
    ]);
    const result = await revokePlanAction({ profileId });
    expect(result.success).toBe(true);
    expect(mockSet).toHaveBeenCalledWith(
      expect.objectContaining({
        subscriptionTier: "free",
        paidLocations: 0,
        manualPlanUntil: null,
      }),
    );
    expect(mockRebalance).toHaveBeenCalledWith(profileId);
  });

  it("refuses to revoke when there is no manual grant", async () => {
    const result = await revokePlanAction({ profileId });
    expect(result.success).toBe(false);
    expect(mockSet).not.toHaveBeenCalled();
  });
});
