import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { LocationOwnership } from "@/lib/locations/claim-guard";

// Runs the real sync-locations handler with Google, the database and the
// ownership reads mocked: what matters is what a run writes and fans out.

const OWNER = "acc-nightclub";
const SYNCING = "acc-dxbnights";
const PROFILE = "profile-1";

const mockResolve =
  jest.fn<
    (
      googleLocationId: string,
    ) => Promise<{ existing: unknown; ownership: LocationOwnership }>
  >();
const mockUpdate =
  jest.fn<
    (
      googleLocationId: string,
      expectedAccountId: string,
      data: Record<string, unknown>,
    ) => Promise<string | null>
  >();
const mockMark =
  jest.fn<
    (
      accountId: string,
      at: Date,
      count: number,
      unimported: number,
    ) => Promise<void>
  >();
const mockInsert = jest.fn();

jest.mock("@/lib/inngest/client", () => ({
  inngest: {
    createFunction: (_config: unknown, _trigger: unknown, handler: unknown) =>
      handler,
  },
}));
jest.mock("@/lib/db", () => ({ db: {} }));
jest.mock("@/lib/db/inngest-db", () => ({
  inngestDb: {
    select: () => ({
      from: () => ({
        // Account lookup ends in .limit(); removed locations awaits .where().
        where: () =>
          Object.assign(Promise.resolve([]), {
            limit: async () => [
              {
                id: "acc-dxbnights",
                googleAccountId: "g-1",
                googleEmail: "info@dxbnights.com",
                status: "connected",
                profileId: "profile-1",
              },
            ],
          }),
      }),
    }),
    insert: () => ({
      values: () => ({ returning: mockInsert }),
    }),
  },
}));
jest.mock("@/lib/inngest/utils/location-ownership", () => ({
  resolveExistingLocation: mockResolve,
  updateOwnedLocation: mockUpdate,
}));
jest.mock("@/lib/inngest/utils/account-locations-sync", () => ({
  markAccountLocationsSynced: mockMark,
  saveClaimConflicts: async () => undefined,
}));
jest.mock("@/lib/inngest/utils/location-plan", () => ({
  loadUserPlanInfo: async () => ({
    planId: "agency",
    planName: "Agency",
    currentLocationCount: 2,
    maxLocations: null,
    canAddMore: true,
  }),
  decideNewLocationImport: () => "insert",
}));
jest.mock("@/lib/inngest/utils/access-token", () => ({
  loadAccessToken: async () => "token",
}));
jest.mock("@/lib/inngest/utils/location-attributes", () => ({
  fetchLocationAttributes: async () => ({
    fetchedAttributes: null,
    socialProfiles: null,
    attributesSyncedAt: null,
  }),
}));
jest.mock("@/lib/google/api-client", () => ({
  fetchLocationMedia: async () => ({ logoUrl: null, coverUrl: null }),
  fetchCoordinatesFromPlaceId: async () => null,
}));
jest.mock("@/lib/locations/pause", () => ({
  rebalancePausedLocations: async () => ({ paused: 0, resumed: 0 }),
}));
jest.mock("@/lib/google/auth", () => ({
  getOAuth2Client: () => ({ setCredentials: () => undefined }),
}));
const mockGoogleLocation = (id: string, title: string) => ({
  name: id,
  title,
  latlng: { latitude: 25.2, longitude: 55.3 },
  metadata: { hasVoiceOfMerchant: true },
});
jest.mock("googleapis", () => ({
  google: {
    mybusinessaccountmanagement: () => ({
      accounts: {
        list: async () => ({ data: { accounts: [{ name: "accounts/1" }] } }),
      },
    }),
    mybusinessbusinessinformation: () => ({
      accounts: {
        locations: {
          list: async () => ({
            data: {
              locations: [
                mockGoogleLocation("locations/shared", "AVENUE"),
                mockGoogleLocation("locations/own", "Disco Dubai"),
              ],
            },
          }),
        },
      },
    }),
  },
}));

const existingRow = (id: string, accountId: string) => ({
  id,
  accountId,
  profileId: PROFILE,
  metadata: null,
  pausedAt: null,
  isLiveOnGoogle: true,
  status: "connected",
  lastLocationsSyncAt: null,
  lastSeenOnGoogleAt: null,
});

type Handler = (ctx: unknown) => Promise<unknown>;
const sendEvent =
  jest.fn<
    (
      id: string,
      events: Array<{ data: { locationId: string } }>,
    ) => Promise<void>
  >();
const step = {
  run: async (_id: string, fn: () => unknown) => fn(),
  sendEvent,
};
const quietLogger = { info: () => {}, warn: () => {}, error: () => {} };

async function runSync(): Promise<void> {
  const mod = await import("@/lib/inngest/functions/sync-locations");
  const handler = mod.syncLocations as unknown as Handler;
  await handler({
    event: { data: { accountId: SYNCING } },
    step,
    logger: quietLogger,
  });
}

const fannedOutLocationIds = (): string[] =>
  sendEvent.mock.calls.flatMap(([, events]) =>
    events.map((e) => e.data.locationId),
  );

describe("sync-locations with a location shared by two accounts of one profile", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUpdate.mockImplementation(async (googleLocationId) =>
      googleLocationId === "locations/shared" ? "row-shared" : "row-own",
    );
  });

  it("a non-owner run leaves the shared location alone: no update, no fan-out", async () => {
    mockResolve.mockImplementation(async (googleLocationId) =>
      googleLocationId === "locations/shared"
        ? { existing: existingRow("row-shared", OWNER), ownership: "leave" }
        : { existing: existingRow("row-own", SYNCING), ownership: "own" },
    );

    await runSync();

    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockUpdate.mock.calls[0]?.[0]).toBe("locations/own");
    expect(mockInsert).not.toHaveBeenCalled();
    expect(fannedOutLocationIds()).not.toContain("row-shared");
    expect(fannedOutLocationIds()).toContain("row-own");
    // Google returned both: the count is per account, not per owned row.
    expect(mockMark).toHaveBeenCalledWith(SYNCING, expect.any(Date), 2, 0);
  });

  it("writes the same run timestamp to the location and the account", async () => {
    mockResolve.mockImplementation(async () => ({
      existing: existingRow("row-own", SYNCING),
      ownership: "own",
    }));

    await runSync();

    const seenAt = mockUpdate.mock.calls[0]?.[2].lastSeenOnGoogleAt as Date;
    const markedAt = mockMark.mock.calls[0]?.[1] as Date;
    expect(seenAt.getTime()).toBe(markedAt.getTime());
  });

  it("takes over a shared location from an invalid owner and fans it out", async () => {
    mockResolve.mockImplementation(async (googleLocationId) =>
      googleLocationId === "locations/shared"
        ? { existing: existingRow("row-shared", OWNER), ownership: "take-over" }
        : { existing: existingRow("row-own", SYNCING), ownership: "own" },
    );

    await runSync();

    const sharedCall = mockUpdate.mock.calls.find(
      ([id]) => id === "locations/shared",
    );
    // Conditional on the old owner, so a concurrent takeover cannot double-write.
    expect(sharedCall?.[1]).toBe(OWNER);
    expect(sharedCall?.[2].accountId).toBe(SYNCING);
    expect(fannedOutLocationIds()).toContain("row-shared");
  });

  it("skips the location when another account took it over first", async () => {
    mockResolve.mockImplementation(async (googleLocationId) =>
      googleLocationId === "locations/shared"
        ? { existing: existingRow("row-shared", OWNER), ownership: "take-over" }
        : { existing: existingRow("row-own", SYNCING), ownership: "own" },
    );
    mockUpdate.mockImplementation(async (googleLocationId) =>
      googleLocationId === "locations/shared" ? null : "row-own",
    );

    await runSync();

    expect(fannedOutLocationIds()).not.toContain("row-shared");
  });
});
