import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import type { z } from "zod";

const accountId = "1b2c3d4e-5f60-4a71-8b92-c3d4e5f60718";
const userId = "7d1f3c2a-4b5e-4f60-8a71-9b2c3d4e5f60";

const mockExisting = jest.fn<() => Promise<{ id: string }[]>>();
const mockUpdateSet = jest.fn<(values: Record<string, unknown>) => unknown>();
const mockInsertValues =
  jest.fn<(values: Record<string, unknown>) => unknown>();
const mockTriggerEvent =
  jest.fn<(event: string, data: Record<string, unknown>) => Promise<void>>();
const mockCtx = {
  user: { id: userId },
  requestId: "req_test",
  db: {
    select: () => ({
      from: () => ({ where: () => ({ limit: mockExisting }) }),
    }),
    update: () => ({
      set: (values: Record<string, unknown>) => {
        mockUpdateSet(values);
        return { where: () => Promise.resolve() };
      },
    }),
    insert: () => ({
      values: (values: Record<string, unknown>) => {
        mockInsertValues(values);
        return { returning: async () => [{ id: accountId }] };
      },
    }),
  },
  helpers: { triggerEvent: mockTriggerEvent },
};

// Runs the handler with a controlled ctx; the real wrapper needs Supabase auth.
jest.mock("@/lib/safe-action", () => ({
  createPublicAction: () => async () => ({ success: false }),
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
jest.mock("@/lib/google/auth", () => ({
  exchangeCodeForTokens: async () => ({
    access_token: "access",
    refresh_token: "refresh",
    expiry_date: Date.now() + 3_600_000,
  }),
  getGoogleRedirectUri: () => "http://localhost/auth/callback",
  getGoogleUserInfo: async () => ({ id: "g-123", email: "info@example.com" }),
  getOAuth2Client: jest.fn(),
}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("@/lib/rate-limit", () => ({
  checkRateLimitOrThrow: jest.fn(),
  getClientIp: jest.fn(),
}));
jest.mock("@/lib/google/shared-grant", () => ({
  isGoogleLoginUsedByOtherProfile: jest.fn(),
}));

type Actions = typeof import("@/app/actions/auth");
let handleGoogleCallbackAction: Actions["handleGoogleCallbackAction"];

describe("Google callback starts the account's location sync", () => {
  beforeAll(async () => {
    ({ handleGoogleCallbackAction } = await import("@/app/actions/auth"));
  });

  beforeEach(() => {
    mockExisting.mockReset().mockResolvedValue([]);
    mockUpdateSet.mockReset();
    mockInsertValues.mockReset();
    mockTriggerEvent.mockReset().mockResolvedValue(undefined);
  });

  it("dispatches the sync for a newly connected account", async () => {
    const result = await handleGoogleCallbackAction({ code: "abc" });

    expect(result.success).toBe(true);
    expect(mockInsertValues).toHaveBeenCalledWith(
      expect.objectContaining({ profileId: userId, googleAccountId: "g-123" }),
    );
    expect(mockTriggerEvent).toHaveBeenCalledWith(
      "app/sync.account_locations",
      { accountId, autoImportIfSingle: true },
    );
  });

  it("marks a reconnected account as pending and dispatches its sync", async () => {
    mockExisting.mockResolvedValue([{ id: accountId }]);

    const result = await handleGoogleCallbackAction({ code: "abc" });

    expect(result.success).toBe(true);
    expect(mockInsertValues).not.toHaveBeenCalled();
    expect(mockUpdateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "connected",
        lastLocationsSyncAt: null,
      }),
    );
    expect(mockTriggerEvent).toHaveBeenCalledWith(
      "app/sync.account_locations",
      { accountId, autoImportIfSingle: true },
    );
  });

  it("still connects the account when the dispatch fails", async () => {
    mockTriggerEvent.mockRejectedValue(new Error("Inngest unreachable"));

    const result = await handleGoogleCallbackAction({ code: "abc" });

    expect(result).toEqual(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({ googleEmail: "info@example.com" }),
      }),
    );
  });
});
