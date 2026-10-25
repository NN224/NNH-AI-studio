import {
  daysSinceStale,
  getLatestPublished,
} from "@/app/(dashboard)/dashboard/locations/[id]/posts/_components/post-recency";
import type { LocationPostDisplayItem } from "@/app/data/posts";

const post = (publishedAt: string | null): LocationPostDisplayItem =>
  ({ id: String(publishedAt), publishedAt }) as LocationPostDisplayItem;
const now = new Date("2026-10-25T12:00:00Z").getTime();

describe("posts recency", () => {
  it("keeps only published posts, max three", () => {
    const list = [
      post(null),
      post("2026-10-24"),
      post("2026-10-23"),
      post("2026-10-22"),
      post("2026-10-21"),
    ];
    expect(getLatestPublished(list)).toHaveLength(3);
  });
  it("is quiet within 7 days, never posted, and flags older", () => {
    expect(daysSinceStale([post("2026-10-20T12:00:00Z")], now)).toBeNull();
    expect(daysSinceStale([], now)).toBeNull();
    expect(daysSinceStale([post("2026-10-10T12:00:00Z")], now)).toBe(15);
  });
});
