import { getPostsVerdict } from "@/lib/posts/posts-verdict";
import { pickPostPhoto } from "@/lib/posts/pick-post-photo";

const NOW = new Date("2026-10-26T12:00:00Z").getTime();
const daysAgo = (n: number): string =>
  new Date(NOW - n * 24 * 60 * 60 * 1000).toISOString();

describe("getPostsVerdict", () => {
  it("never when there are no posts", () => {
    expect(getPostsVerdict([], NOW)).toEqual({ kind: "never" });
  });

  it("recent at 7 days or less, counting this month", () => {
    expect(getPostsVerdict([daysAgo(2), daysAgo(40)], NOW)).toEqual({
      kind: "recent",
      days: 2,
      monthCount: 1,
    });
    expect(getPostsVerdict([daysAgo(7)], NOW).kind).toBe("recent");
  });

  it("stale after 7 days, using the newest post", () => {
    expect(getPostsVerdict([daysAgo(30), daysAgo(8)], NOW)).toMatchObject({
      kind: "stale",
      days: 8,
    });
  });
});

describe("pickPostPhoto", () => {
  it("follows INTERIOR, EXTERIOR, ADDITIONAL, COVER and skips LOGO", () => {
    const rows = [
      { category: "LOGO", url: "logo" },
      { category: "COVER", url: "cover" },
      { category: "EXTERIOR", url: "ext" },
    ];
    expect(pickPostPhoto(rows)).toBe("ext");
    expect(pickPostPhoto(rows.slice(0, 2))).toBe("cover");
    expect(pickPostPhoto(rows.slice(0, 1))).toBeNull();
  });
});
