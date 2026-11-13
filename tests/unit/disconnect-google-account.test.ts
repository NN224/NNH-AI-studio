import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import type { SQL } from "drizzle-orm";

type Row = {
  id: string;
  profileId: string;
  googleEmail: string;
  accessToken: string;
  refreshToken: string;
  status: string;
};

const mockState: { rows: Row[] } = { rows: [] };
const mockRevokeToken = jest.fn<(token: string) => Promise<void>>();
const mockUsedElsewhere =
  jest.fn<(email: string, profileId: string) => Promise<boolean>>();

/** Evaluates the `"table"."col" = $n [and ...]` conditions this code builds. */
function mockMatcher(cond: SQL): (row: Row) => boolean {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PgDialect } = require("drizzle-orm/pg-core");
  const { sql, params } = new PgDialect().sqlToQuery(cond);
  const parts = String(sql)
    .replace(/^\(|\)$/g, "")
    .split(" and ");
  const checks = parts.map((part) => {
    const m = /^"\w+"\."(\w+)" = \$(\d+)$/.exec(part);
    if (m === null) throw new Error(`Unsupported condition: ${part}`);
    const key = m[1].replace(/_(\w)/g, (_s, c: string) => c.toUpperCase());
    return { key: key as keyof Row, value: params[Number(m[2]) - 1] };
  });
  return (row) => checks.every((c) => row[c.key] === c.value);
}

jest.mock("@/lib/db", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: async (cond: SQL) => mockState.rows.filter(mockMatcher(cond)),
      }),
    }),
    update: () => ({
      set: (values: Partial<Row>) => ({
        where: async (cond: SQL) => {
          const hit = mockMatcher(cond);
          mockState.rows = mockState.rows.map((r) =>
            hit(r) ? { ...r, ...values } : r,
          );
        },
      }),
    }),
  },
}));
jest.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: { id: "user-1" } }, error: null }),
    },
  }),
}));
jest.mock("next/cache", () => ({ revalidatePath: () => undefined }));
jest.mock("@/lib/google/auth", () => ({
  getOAuth2Client: () => ({ revokeToken: mockRevokeToken }),
  exchangeCodeForTokens: jest.fn(),
  getGoogleRedirectUri: jest.fn(),
  getGoogleUserInfo: jest.fn(),
}));
jest.mock("@/lib/rate-limit", () => ({
  checkRateLimitOrThrow: jest.fn(),
  getClientIp: () => "203.0.113.7",
}));
jest.mock("@/lib/google/connected-account", () => ({
  connectGoogleAccountAndSync: jest.fn(),
}));
jest.mock("@/lib/google/shared-grant", () => ({
  isGoogleLoginUsedByOtherProfile: mockUsedElsewhere,
}));

const ACC_A = "11111111-1111-4111-8111-111111111111";
const ACC_B = "22222222-2222-4222-8222-222222222222";
const ACC_OTHER = "33333333-3333-4333-8333-333333333333";

const account = (id: string, profileId: string, email: string): Row => ({
  id,
  profileId,
  googleEmail: email,
  accessToken: `access-${id}`,
  refreshToken: `refresh-${id}`,
  status: "connected",
});

const statusOf = (id: string): string | undefined =>
  mockState.rows.find((r) => r.id === id)?.status;

type Action = (typeof import("@/app/actions/auth"))["disconnectGoogleAction"];
let disconnectGoogleAction: Action;

describe("disconnectGoogleAction", () => {
  beforeAll(async () => {
    ({ disconnectGoogleAction } = await import("@/app/actions/auth"));
  });

  beforeEach(() => {
    mockState.rows = [
      account(ACC_A, "user-1", "a@example.com"),
      account(ACC_B, "user-1", "b@example.com"),
      account(ACC_OTHER, "user-2", "other@example.com"),
    ];
    mockRevokeToken.mockReset().mockResolvedValue(undefined);
    mockUsedElsewhere.mockReset().mockResolvedValue(false);
  });

  it("disconnects one account and leaves the user's other accounts untouched", async () => {
    const result = await disconnectGoogleAction({ accountId: ACC_A });

    expect(result.success).toBe(true);
    expect(statusOf(ACC_A)).toBe("disconnected");
    expect(statusOf(ACC_B)).toBe("connected");
    expect(statusOf(ACC_OTHER)).toBe("connected");
    expect(mockRevokeToken.mock.calls).toEqual([[`refresh-${ACC_A}`]]);
    expect(mockState.rows.find((r) => r.id === ACC_B)?.refreshToken).toBe(
      `refresh-${ACC_B}`,
    );
  });

  it("fails and changes nothing for an account of another user", async () => {
    const before = mockState.rows;
    const result = await disconnectGoogleAction({ accountId: ACC_OTHER });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Google account not found");
    expect(mockState.rows).toEqual(before);
    expect(mockRevokeToken).not.toHaveBeenCalled();
  });

  it("disconnects every account of the user when no account is given", async () => {
    const result = await disconnectGoogleAction();

    expect(result.success).toBe(true);
    expect(statusOf(ACC_A)).toBe("disconnected");
    expect(statusOf(ACC_B)).toBe("disconnected");
    expect(statusOf(ACC_OTHER)).toBe("connected");
    expect(mockRevokeToken).toHaveBeenCalledTimes(2);
  });

  it("does not revoke the Google grant another profile still uses", async () => {
    mockUsedElsewhere.mockResolvedValue(true);
    const result = await disconnectGoogleAction({ accountId: ACC_A });

    expect(result.success).toBe(true);
    expect(mockUsedElsewhere).toHaveBeenCalledWith("a@example.com", "user-1");
    expect(mockRevokeToken).not.toHaveBeenCalled();
    expect(statusOf(ACC_A)).toBe("disconnected");
  });

  it("still disconnects when Google refuses the revoke", async () => {
    mockRevokeToken.mockRejectedValue(new Error("invalid_token"));
    const result = await disconnectGoogleAction({ accountId: ACC_A });

    expect(result.success).toBe(true);
    expect(statusOf(ACC_A)).toBe("disconnected");
    expect(mockState.rows.find((r) => r.id === ACC_A)?.refreshToken).toBe("");
  });

  it("rejects an account id that is not a uuid", async () => {
    const result = await disconnectGoogleAction({ accountId: "nope" });

    expect(result.success).toBe(false);
    expect(mockState.rows.every((r) => r.status === "connected")).toBe(true);
  });
});
