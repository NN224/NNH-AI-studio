import { splitWhereFound } from "@/lib/insights/where-found";

const views = (
  maps_desktop: number,
  maps_mobile: number,
  search_desktop: number,
  search_mobile: number,
) => ({
  maps_desktop,
  maps_mobile,
  search_desktop,
  search_mobile,
  total: maps_desktop + maps_mobile + search_desktop + search_mobile,
});

describe("splitWhereFound", () => {
  it("splits views by source and by device with shares and changes", () => {
    const split = splitWhereFound(views(10, 30, 20, 40), views(10, 10, 20, 40));
    expect(split?.total).toBe(100);
    expect(split?.sources.map((p) => [p.key, p.value, p.sharePct])).toEqual([
      ["maps", 40, 40],
      ["search", 60, 60],
    ]);
    expect(split?.devices.map((p) => [p.key, p.value, p.sharePct])).toEqual([
      ["mobile", 70, 70],
      ["desktop", 30, 30],
    ]);
    expect(split?.sources[0].changePct).toBe(100);
    expect(split?.sources[1].changePct).toBe(0);
  });

  it("has no change when there is no previous period or it had none", () => {
    expect(
      splitWhereFound(views(1, 1, 1, 1), null)?.sources[0].changePct,
    ).toBeNull();
    expect(
      splitWhereFound(views(1, 1, 1, 1), views(0, 0, 0, 0))?.devices[1]
        .changePct,
    ).toBeNull();
  });

  it("returns null when there are no views", () => {
    expect(splitWhereFound(views(0, 0, 0, 0), null)).toBeNull();
  });
});
