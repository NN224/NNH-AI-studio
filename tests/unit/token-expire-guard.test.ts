import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";

const selectLimit = jest.fn<() => Promise<unknown[]>>();
const updateReturning = jest.fn<() => Promise<unknown[]>>();
const updateWhere = jest.fn((_where: unknown) => ({
  returning: updateReturning,
}));
const updateSet = jest.fn((_values: unknown) => ({ where: updateWhere }));
const update = jest.fn(() => ({ set: updateSet }));

jest.mock("@/lib/db", () => ({
  db: {
    select: () => ({
      from: () => ({ where: () => ({ limit: selectLimit }) }),
    }),
    update: () => update(),
  },
}));

import { encryptToken } from "@/lib/crypto/token-cipher";

// Loaded lazily so the @/lib/db mock above is in place first.
const markAccountExpired = async (
  accountId: string,
  failedRefreshToken: string,
): Promise<boolean> =>
  (await import("@/lib/google/api-client")).markAccountExpired(
    accountId,
    failedRefreshToken,
  );

const KEY_ENV = "GOOGLE_TOKEN_ENCRYPTION_KEY";
const previousKey = process.env[KEY_ENV];

beforeAll(() => {
  process.env[KEY_ENV] = Buffer.alloc(32, 7).toString("base64");
});

afterAll(() => {
  if (previousKey === undefined) delete process.env[KEY_ENV];
  else process.env[KEY_ENV] = previousKey;
});

describe("markAccountExpired reconnect guard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    updateReturning.mockResolvedValue([{ id: "acc_1" }]);
  });

  it("does not expire an account that was reconnected with a new refresh token", async () => {
    selectLimit.mockResolvedValue([
      { storedRefreshToken: encryptToken("new-token") },
    ]);

    const expired = await markAccountExpired("acc_1", "old-token");

    expect(expired).toBe(false);
    expect(update).not.toHaveBeenCalled();
  });

  it("expires the account only where the stored ciphertext is unchanged", async () => {
    const storedCiphertext = encryptToken("old-token");
    // Random IV: the same token never encrypts to the same value twice.
    expect(encryptToken("old-token")).not.toBe(storedCiphertext);
    selectLimit.mockResolvedValue([{ storedRefreshToken: storedCiphertext }]);

    const expired = await markAccountExpired("acc_1", "old-token");

    expect(expired).toBe(true);
    expect(updateSet).toHaveBeenCalledWith(
      expect.objectContaining({ status: "expired" }),
    );
    // WHERE id = ? AND refresh_token = <stored ciphertext>, so a reconnect
    // landing between the read and the write is not overwritten.
    const seen = new WeakSet<object>();
    const whereJson = JSON.stringify(
      (updateWhere.mock.calls[0] as unknown[])[0],
      (_key, value: unknown) => {
        if (typeof value === "object" && value !== null) {
          if (seen.has(value)) return undefined;
          seen.add(value);
        }
        return value;
      },
    );
    expect(whereJson).toContain(storedCiphertext);
  });

  it("does nothing when the account no longer exists", async () => {
    selectLimit.mockResolvedValue([]);

    expect(await markAccountExpired("acc_1", "old-token")).toBe(false);
    expect(update).not.toHaveBeenCalled();
  });
});
