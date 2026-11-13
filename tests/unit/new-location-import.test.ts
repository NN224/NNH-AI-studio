import { describe, expect, it, jest } from "@jest/globals";

jest.mock("@/lib/db/inngest-db", () => ({ inngestDb: {} }));

const load = async () =>
  (await import("@/lib/inngest/utils/location-plan")).decideNewLocationImport;

const roomForOne = { currentLocationCount: 0, maxLocations: 1 };
const full = { currentLocationCount: 1, maxLocations: 1 };
const base = {
  googleLocationId: "locations/1",
  importGoogleLocationIds: undefined,
  autoImportIfSingle: false,
  googleLocationCount: 1,
  isLive: true,
  plan: roomForOne,
  liveInsertedThisRun: 0,
};

describe("decideNewLocationImport (may a fetched new location be inserted)", () => {
  it("inserts nothing the customer did not choose", async () => {
    const decide = await load();
    expect(decide(base)).toBe("not_chosen");
    expect(decide({ ...base, importGoogleLocationIds: ["locations/2"] })).toBe(
      "not_chosen",
    );
  });

  it("inserts a chosen location while the plan has room", async () => {
    const decide = await load();
    expect(decide({ ...base, importGoogleLocationIds: ["locations/1"] })).toBe(
      "insert",
    );
  });

  it("refuses a chosen live location over the cap", async () => {
    const decide = await load();
    expect(
      decide({
        ...base,
        importGoogleLocationIds: ["locations/1"],
        plan: full,
      }),
    ).toBe("over_limit");
  });

  it("inserts a chosen location that is not live even when the plan is full", async () => {
    const decide = await load();
    expect(
      decide({
        ...base,
        importGoogleLocationIds: ["locations/1"],
        plan: full,
        isLive: false,
      }),
    ).toBe("insert");
  });

  it("auto-imports only when Google returned exactly one location", async () => {
    const decide = await load();
    expect(decide({ ...base, autoImportIfSingle: true })).toBe("insert");
    expect(
      decide({ ...base, autoImportIfSingle: true, googleLocationCount: 2 }),
    ).toBe("not_chosen");
    expect(
      decide({ ...base, autoImportIfSingle: true, googleLocationCount: 0 }),
    ).toBe("not_chosen");
  });

  it("the single-profile exception never exceeds the plan cap", async () => {
    const decide = await load();
    expect(decide({ ...base, autoImportIfSingle: true, plan: full })).toBe(
      "over_limit",
    );
  });

  it("the single-profile exception imports a not-live profile (inactive card)", async () => {
    const decide = await load();
    expect(
      decide({ ...base, autoImportIfSingle: true, plan: full, isLive: false }),
    ).toBe("insert");
  });

  it("counts live locations inserted earlier in the same run", async () => {
    const decide = await load();
    expect(
      decide({
        ...base,
        importGoogleLocationIds: ["locations/1"],
        liveInsertedThisRun: 1,
      }),
    ).toBe("over_limit");
  });
});
