import { describe, expect, it } from "@jest/globals";
import { selectLocationsToPause } from "@/lib/locations/pause";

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
