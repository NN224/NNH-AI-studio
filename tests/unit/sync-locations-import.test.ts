import { beforeEach, describe, expect, it, jest } from "@jest/globals";

// Runs the real sync-locations handler with Google and the database mocked:
// which new locations a full account sync inserts, and the unimported count.

const ACCOUNT = "acc-1";

const mockMark =
  jest.fn<
    (
      accountId: string,
      at: Date,
      count: number,
      unimported: number,
    ) => Promise<void>
  >();
const mockInsert = jest.fn<() => Promise<Array<{ id: string }>>>();
const mockInsertValues =
  jest.fn<(row: { googleLocationId: string }) => unknown>();
let googleLocations: Array<Record<string, unknown>> = [];
let accountNeverSynced = false;
let planMax: number | null = null;
let removedIds: string[] = [];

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
          Object.assign(
            Promise.resolve(
              removedIds.map((googleLocationId) => ({ googleLocationId })),
            ),
            {
              limit: async () => [
                {
                  id: ACCOUNT,
                  googleAccountId: "g-1",
                  googleEmail: "owner@example.com",
                  status: "connected",
                  profileId: "profile-1",
                  lastLocationsSyncAt: accountNeverSynced ? null : new Date(),
                },
              ],
            },
          ),
      }),
    }),
    insert: () => ({
      values: (row: { googleLocationId: string }) => {
        mockInsertValues(row);
        return { returning: mockInsert };
      },
    }),
  },
}));
jest.mock("@/lib/inngest/utils/location-ownership", () => ({
  resolveExistingLocation: async () => ({ existing: null, ownership: "new" }),
  updateOwnedLocation: async () => null,
}));
jest.mock("@/lib/inngest/utils/account-locations-sync", () => ({
  markAccountLocationsSynced: mockMark,
  saveClaimConflicts: async () => undefined,
}));
jest.mock("@/lib/inngest/utils/location-plan", () => {
  const actual = jest.requireActual<
    typeof import("@/lib/inngest/utils/location-plan")
  >("@/lib/inngest/utils/location-plan");
  return {
    decideNewLocationImport: actual.decideNewLocationImport,
    loadUserPlanInfo: async () => ({
      planId: "pro",
      planName: "Pro",
      currentLocationCount: 0,
      maxLocations: planMax,
      canAddMore: true,
    }),
  };
});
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
          list: async () => ({ data: { locations: googleLocations } }),
        },
      },
    }),
  },
}));

const profile = (id: string, live = true) => ({
  name: id,
  title: id,
  latlng: { latitude: 25.2, longitude: 55.3 },
  metadata: { hasVoiceOfMerchant: live },
});

type Handler = (ctx: unknown) => Promise<unknown>;
const step = {
  run: async (_id: string, fn: () => unknown) => fn(),
  sendEvent: async () => undefined,
};
const quietLogger = { info: () => {}, warn: () => {}, error: () => {} };

async function runSync(data: Record<string, unknown> = {}): Promise<void> {
  const mod = await import("@/lib/inngest/functions/sync-locations");
  const handler = mod.syncLocations as unknown as Handler;
  await handler({
    event: { data: { accountId: ACCOUNT, ...data } },
    step,
    logger: quietLogger,
  });
}

const insertedIds = (): string[] =>
  mockInsertValues.mock.calls.map(([row]) => row.googleLocationId);
const unimported = (): number | undefined => mockMark.mock.calls[0]?.[3];

describe("sync-locations imports only what the customer chose", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockInsert.mockResolvedValue([{ id: "row-new" }]);
    googleLocations = [profile("locations/a"), profile("locations/b")];
    accountNeverSynced = false;
    planMax = null;
    removedIds = [];
  });

  it("a full sync with no import list inserts nothing and records the count", async () => {
    await runSync();
    expect(insertedIds()).toEqual([]);
    expect(unimported()).toBe(2);
  });

  it("with an import list inserts exactly those", async () => {
    await runSync({ importGoogleLocationIds: ["locations/b"] });
    expect(insertedIds()).toEqual(["locations/b"]);
    expect(unimported()).toBe(1);
  });

  it("autoImportIfSingle inserts when Google returned exactly one", async () => {
    googleLocations = [profile("locations/a")];
    await runSync({ autoImportIfSingle: true });
    expect(insertedIds()).toEqual(["locations/a"]);
    expect(unimported()).toBe(0);
  });

  it("autoImportIfSingle inserts nothing when Google returned several", async () => {
    await runSync({ autoImportIfSingle: true });
    expect(insertedIds()).toEqual([]);
    expect(unimported()).toBe(2);
  });

  it("an account's first sync imports its only profile even without the flag", async () => {
    googleLocations = [profile("locations/a")];
    accountNeverSynced = true;
    await runSync();
    expect(insertedIds()).toEqual(["locations/a"]);
  });

  it("the single profile is not imported over the plan cap, and counts as unimported", async () => {
    googleLocations = [profile("locations/a")];
    planMax = 0;
    await runSync({ autoImportIfSingle: true });
    expect(insertedIds()).toEqual([]);
    expect(unimported()).toBe(1);
  });

  it("a removed profile is neither imported nor counted", async () => {
    googleLocations = [profile("locations/a")];
    removedIds = ["locations/a"];
    await runSync({ autoImportIfSingle: true });
    expect(insertedIds()).toEqual([]);
    expect(unimported()).toBe(0);
  });
});
