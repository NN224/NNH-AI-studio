import type { LocationPostDisplayItem } from "@/app/data/posts";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Newest first, as the page already sorts them; only posts that went out. */
export function getLatestPublished(
  posts: LocationPostDisplayItem[],
  limit = 3,
): LocationPostDisplayItem[] {
  return posts.filter((p) => p.publishedAt !== null).slice(0, limit);
}

/** Whole days since the newest published post, or null when quiet for 7 days or less (or never posted). */
export function daysSinceStale(
  published: LocationPostDisplayItem[],
  now: number = Date.now(),
  thresholdDays = 7,
): number | null {
  const latest = published[0]?.publishedAt;
  if (!latest) return null;
  const days = Math.floor((now - new Date(latest).getTime()) / DAY_MS);
  return days > thresholdDays ? days : null;
}
