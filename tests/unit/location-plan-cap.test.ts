import { describe, expect, it, jest } from "@jest/globals";

jest.mock("@/lib/db/inngest-db", () => ({ inngestDb: {} }));

const load = async () =>
  (await import("@/lib/inngest/utils/location-plan")).canInsertLocation;

describe("canInsertLocation (insert-time plan cap)", () => {
  const plan = { currentLocationCount: 1, maxLocations: 1 };

  it("refuses a new live location over the cap", async () => {
    const canInsertLocation = await load();
    expect(canInsertLocation(plan, 0, true)).toBe(false);
  });

  it("always imports a location that is not live: it does not count", async () => {
    const canInsertLocation = await load();
    expect(canInsertLocation(plan, 5, false)).toBe(true);
  });

  it("counts live locations inserted earlier in the same run", async () => {
    const canInsertLocation = await load();
    const roomForTwo = { currentLocationCount: 1, maxLocations: 3 };
    expect(canInsertLocation(roomForTwo, 1, true)).toBe(true);
    expect(canInsertLocation(roomForTwo, 2, true)).toBe(false);
  });

  it("never refuses on an unlimited plan", async () => {
    const canInsertLocation = await load();
    expect(
      canInsertLocation(
        { currentLocationCount: 99, maxLocations: null },
        9,
        true,
      ),
    ).toBe(true);
  });
});
