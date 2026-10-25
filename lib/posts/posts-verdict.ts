export type PostsVerdict =
  | { kind: "never" }
  | { kind: "stale"; days: number; monthCount: number }
  | { kind: "recent"; days: number; monthCount: number };

const DAY_MS = 24 * 60 * 60 * 1000;
const STALE_AFTER_DAYS = 7;

/** Picks the message at the top of the Posts tab from the published dates (ISO strings). */
export function getPostsVerdict(
  publishedAt: string[],
  now: number = Date.now(),
): PostsVerdict {
  if (publishedAt.length === 0) return { kind: "never" };
  const times = publishedAt.map((d) => new Date(d).getTime());
  const days = Math.max(0, Math.floor((now - Math.max(...times)) / DAY_MS));
  const current = new Date(now);
  const monthCount = times.filter((ms) => {
    const d = new Date(ms);
    return (
      d.getFullYear() === current.getFullYear() &&
      d.getMonth() === current.getMonth()
    );
  }).length;
  return days > STALE_AFTER_DAYS
    ? { kind: "stale", days, monthCount }
    : { kind: "recent", days, monthCount };
}
