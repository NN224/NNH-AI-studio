import { beforeEach, describe, expect, it, jest } from "@jest/globals";

interface StateRow {
  id: string;
  pausedAt: Date | null;
  isLiveOnGoogle: boolean;
}

const mockRebalance = jest.fn<(profileId: string) => Promise<unknown>>();
const mockStateRows = jest.fn<() => Promise<StateRow[]>>();

jest.mock("@/lib/locations/pause", () => ({
  rebalancePausedLocations: mockRebalance,
}));
jest.mock("@/lib/db/inngest-db", () => ({
  inngestDb: {
    select: () => ({ from: () => ({ where: mockStateRows }) }),
  },
}));

const now = new Date("2026-11-13T05:00:00Z");
const loc = (id: string, isLiveOnGoogle: boolean, pausedAt: Date | null) => ({
  id,
  googleLocationId: `locations/${id}`,
  pausedAt,
  isLiveOnGoogle,
});

const load = async () => import("@/lib/inngest/utils/location-live-sync");

describe("liveStatusFields", () => {
  it("parks a location that just went live as paused and asks for a rebalance", async () => {
    const { liveStatusFields } = await load();
    expect(liveStatusFields(false, true, now)).toEqual({
      fields: { isLiveOnGoogle: true, pausedAt: now },
      changed: true,
    });
  });

  it("flags a live location that Google no longer reports live", async () => {
    const { liveStatusFields } = await load();
    expect(liveStatusFields(true, false, now)).toEqual({
      fields: { isLiveOnGoogle: false },
      changed: true,
    });
  });

  it("only keeps the flag current when nothing changed or the row is new", async () => {
    const { liveStatusFields } = await load();
    expect(liveStatusFields(true, true, now)).toEqual({
      fields: { isLiveOnGoogle: true },
      changed: false,
    });
    expect(liveStatusFields(null, false, now)).toEqual({
      fields: { isLiveOnGoogle: false },
      changed: false,
    });
  });
});

describe("buildChildSyncEvents", () => {
  it("fans out only live, active locations", async () => {
    const { buildChildSyncEvents } = await load();
    const { events, activeCount } = buildChildSyncEvents("acc-1", [
      loc("live", true, null),
      loc("paused", true, now),
      loc("disco", false, null),
    ]);

    expect(activeCount).toBe(1);
    expect(events.map((e) => e.name)).toEqual([
      "app/sync.location_reviews",
      "app/sync.location_media",
      "app/sync.location_dna",
      "resource/posts.sync",
    ]);
    expect(events.every((e) => e.data.locationId === "live")).toBe(true);
  });
});

describe("rebalanceAfterLiveChange", () => {
  beforeEach(() => {
    mockRebalance.mockReset().mockResolvedValue({ paused: 0, resumed: 1 });
    mockStateRows.mockReset();
  });

  it("re-applies the plan cap and returns the states the fan-out must use", async () => {
    const { rebalanceAfterLiveChange, buildChildSyncEvents } = await load();
    // Disco just went live and was parked paused; the plan had room.
    mockStateRows.mockResolvedValue([
      { id: "disco", pausedAt: null, isLiveOnGoogle: true },
      { id: "a", pausedAt: null, isLiveOnGoogle: true },
    ]);

    const fresh = await rebalanceAfterLiveChange("profile-1", [
      loc("disco", true, now),
      loc("a", true, null),
    ]);

    expect(mockRebalance).toHaveBeenCalledWith("profile-1");
    expect(buildChildSyncEvents("acc-1", fresh).activeCount).toBe(2);
  });

  it("keeps a location that went live on a full plan out of the fan-out", async () => {
    const { rebalanceAfterLiveChange, buildChildSyncEvents } = await load();
    mockStateRows.mockResolvedValue([
      { id: "disco", pausedAt: now, isLiveOnGoogle: true },
      { id: "a", pausedAt: null, isLiveOnGoogle: true },
    ]);

    const fresh = await rebalanceAfterLiveChange("profile-1", [
      loc("disco", true, now),
      loc("a", true, null),
    ]);

    const { events } = buildChildSyncEvents("acc-1", fresh);
    expect(events.some((e) => e.data.locationId === "disco")).toBe(false);
  });
});
