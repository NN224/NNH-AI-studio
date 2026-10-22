import {
  buildComparison,
  pickComparableType,
  usableNeighbours,
  type Neighbour,
} from "@/lib/venue-check/compare";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 9, 22);

const n = (placeId: string, reviewCount: number, rating: number | null = 4.5, businessStatus = "OPERATIONAL"): Neighbour => ({
  placeId,
  name: placeId,
  rating,
  reviewCount,
  businessStatus,
});

describe("pickComparableType", () => {
  it("prefers the most specific type", () => {
    expect(pickComparableType(["establishment", "bar", "night_club"])).toBe("night_club");
  });
  it("returns null for types we do not compare", () => {
    expect(pickComparableType(["establishment", "point_of_interest", "lawyer"])).toBeNull();
  });
});

describe("usableNeighbours", () => {
  it("drops the venue itself, duplicates, closed places and places without reviews", () => {
    const result = usableNeighbours("me", [n("me", 400), n("a", 10), n("a", 10), n("b", 0), n("c", 50, 4, "CLOSED_TEMPORARILY"), n("d", 5)]);
    expect(result.map((x) => x.placeId)).toEqual(["a", "d"]);
  });
});

describe("buildComparison", () => {
  const venue = { placeId: "me", rating: 4.7, reviewCount: 439, newestReviewAt: NOW - 6 * DAY };
  const neighbours = [n("t1", 1770, 4.4), n("t2", 1177, 4.3), n("t3", 679, 3.9), n("x", 31, 4.2), n("y", 439, 5)];

  it("ranks by review count, with ties going to the venue", () => {
    const c = buildComparison(venue, "night_club", neighbours, new Map(), NOW)!;
    expect(c.reviewRank).toBe(4);
    expect(c.total).toBe(6);
    expect(c.isInTop).toBe(false);
    expect(c.top.map((x) => x.placeId)).toEqual(["t1", "t2", "t3"]);
    expect(c.topAverageReviews).toBe(1209);
    expect(c.areaAverageRating).toBe(4.4);
  });

  it("reports review freshness for the venue and the median of the top neighbours", () => {
    const times = new Map([["t1", NOW - DAY], ["t2", NOW - 3 * DAY], ["t3", null]]);
    const c = buildComparison(venue, "night_club", neighbours, times, NOW)!;
    expect(c.newestReviewDays).toBe(6);
    expect(c.topNewestReviewDays).toBe(2);
  });

  it("refuses to compare with too few neighbours", () => {
    expect(buildComparison(venue, "night_club", neighbours.slice(0, 2), new Map(), NOW)).toBeNull();
  });
});
