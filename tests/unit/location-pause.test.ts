import { describe, expect, it } from "@jest/globals";
import {
  planPauseChanges,
  selectLocationsToPause,
} from "@/lib/locations/pause";

describe("selectLocationsToPause", () => {
  it("keeps all locations when max is Infinity", () => {
    const ids = ["loc-1", "loc-2", "loc-3"];
    const result = selectLocationsToPause(ids, Infinity);
    expect(result.keep).toEqual(["loc-1", "loc-2", "loc-3"]);
    expect(result.pause).toEqual([]);
  });

  it("keeps all locations when count is less than or equal to max", () => {
    const ids = ["loc-1", "loc-2"];
    const result = selectLocationsToPause(ids, 3);
    expect(result.keep).toEqual(["loc-1", "loc-2"]);
    expect(result.pause).toEqual([]);

    const exactResult = selectLocationsToPause(ids, 2);
    expect(exactResult.keep).toEqual(["loc-1", "loc-2"]);
    expect(exactResult.pause).toEqual([]);
  });

  it("keeps oldest max locations and pauses the rest", () => {
    const ids = ["loc-1", "loc-2", "loc-3", "loc-4", "loc-5"];
    const result = selectLocationsToPause(ids, 2);
    expect(result.keep).toEqual(["loc-1", "loc-2"]);
    expect(result.pause).toEqual(["loc-3", "loc-4", "loc-5"]);
  });

  it("pauses all locations when max is 0", () => {
    const ids = ["loc-1", "loc-2"];
    const result = selectLocationsToPause(ids, 0);
    expect(result.keep).toEqual([]);
    expect(result.pause).toEqual(["loc-1", "loc-2"]);
  });

  it("handles empty location lists gracefully", () => {
    const result = selectLocationsToPause([], 5);
    expect(result.keep).toEqual([]);
    expect(result.pause).toEqual([]);
  });

  it("handles negative max as 0", () => {
    const ids = ["loc-1", "loc-2"];
    const result = selectLocationsToPause(ids, -1);
    expect(result.keep).toEqual([]);
    expect(result.pause).toEqual(["loc-1", "loc-2"]);
  });
});

describe("planPauseChanges", () => {
  const paused = new Date("2026-11-01T00:00:00Z");
  const live = (id: string, pausedAt: Date | null = null) => ({
    id,
    pausedAt,
    isLiveOnGoogle: true,
  });
  const notLive = (id: string, pausedAt: Date | null = null) => ({
    id,
    pausedAt,
    isLiveOnGoogle: false,
  });

  it("does not count locations that are not live on Google", () => {
    // Oldest first: a not-live profile older than the two live ones.
    const rows = [notLive("disco"), live("a"), live("b")];
    expect(planPauseChanges(rows, 2)).toEqual({ toPause: [], toResume: [] });
  });

  it("never pauses or resumes a not-live location", () => {
    const rows = [notLive("disco", paused), notLive("x"), live("a")];
    expect(planPauseChanges(rows, 0)).toEqual({
      toPause: ["a"],
      toResume: [],
    });
  });

  it("keeps active live locations before resuming an older paused one", () => {
    // "old" just became live and was parked paused; the plan is full.
    const rows = [live("old", paused), live("a"), live("b")];
    expect(planPauseChanges(rows, 2)).toEqual({
      toPause: [],
      toResume: [],
    });
  });

  it("resumes the paused location when a slot is free", () => {
    const rows = [live("old", paused), live("a"), notLive("disco")];
    expect(planPauseChanges(rows, 2)).toEqual({
      toPause: [],
      toResume: ["old"],
    });
  });

  it("pauses the newest active live locations over the cap", () => {
    const rows = [live("a"), notLive("disco"), live("b"), live("c")];
    expect(planPauseChanges(rows, 1)).toEqual({
      toPause: ["b", "c"],
      toResume: [],
    });
  });

  it("keeps everything live active on an unlimited plan", () => {
    const rows = [live("a", paused), live("b"), notLive("disco")];
    expect(planPauseChanges(rows, Infinity)).toEqual({
      toPause: [],
      toResume: ["a"],
    });
  });
});
