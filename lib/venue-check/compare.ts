/**
 * Compares a venue with its neighbours of the same category, using only public
 * Google Places data. Pure: the API route fetches, this decides.
 */

/** Place types worth comparing on, most specific first (a night club is also a bar). */
export const COMPARABLE_TYPES = [
  "night_club",
  "bar",
  "restaurant",
  "cafe",
  "bakery",
  "meal_takeaway",
  "beauty_salon",
  "hair_care",
  "spa",
  "gym",
  "lodging",
] as const;

export type ComparableType = (typeof COMPARABLE_TYPES)[number];

/** Fewer neighbours than this and a rank says nothing. */
export const MIN_COMPETITORS = 3;
export const TOP_COUNT = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

export function pickComparableType(types: readonly string[]): ComparableType | null {
  return COMPARABLE_TYPES.find((type) => types.includes(type)) ?? null;
}

export interface Neighbour {
  placeId: string;
  name: string;
  rating: number | null;
  reviewCount: number;
  businessStatus?: string;
}

export interface VenueStats {
  placeId: string;
  rating: number | null;
  reviewCount: number;
  /** Unix ms of the newest review, or null when Google returned none. */
  newestReviewAt: number | null;
}

export interface Comparison {
  type: ComparableType;
  /** 1-based position by review count among the venue and its neighbours. */
  reviewRank: number;
  total: number;
  top: Neighbour[];
  isInTop: boolean;
  topAverageReviews: number;
  areaAverageRating: number | null;
  /** Days since the venue's newest review; null when unknown. */
  newestReviewDays: number | null;
  /** Median days since the top neighbours' newest reviews; null when unknown. */
  topNewestReviewDays: number | null;
}

/** Operational neighbours with reviews, excluding the venue itself. */
export function usableNeighbours(venuePlaceId: string, results: readonly Neighbour[]): Neighbour[] {
  const seen = new Set<string>();
  return results.filter((n) => {
    if (n.placeId === venuePlaceId || seen.has(n.placeId)) return false;
    seen.add(n.placeId);
    return n.reviewCount > 0 && (n.businessStatus ?? "OPERATIONAL") === "OPERATIONAL";
  });
}

function daysSince(at: number | null, now: number): number | null {
  return at === null ? null : Math.max(0, Math.floor((now - at) / DAY_MS));
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
}

/**
 * @param topNewestReviewAt newest-review times for the top neighbours, by placeId.
 * @returns null when there are too few neighbours for a fair comparison.
 */
export function buildComparison(
  venue: VenueStats,
  type: ComparableType,
  neighbours: readonly Neighbour[],
  topNewestReviewAt: ReadonlyMap<string, number | null>,
  now: number,
): Comparison | null {
  if (neighbours.length < MIN_COMPETITORS) return null;

  const byReviews = [...neighbours].sort((a, b) => b.reviewCount - a.reviewCount);
  const top = byReviews.slice(0, TOP_COUNT);
  // Ties go to the venue: equal counts should not read as being behind.
  const reviewRank = byReviews.filter((n) => n.reviewCount > venue.reviewCount).length + 1;

  const rated = neighbours.flatMap((n) => (n.rating === null ? [] : [n.rating]));
  const areaAverageRating =
    rated.length === 0 ? null : Math.round((rated.reduce((s, r) => s + r, 0) / rated.length) * 10) / 10;

  const topDays = top.flatMap((n) => {
    const days = daysSince(topNewestReviewAt.get(n.placeId) ?? null, now);
    return days === null ? [] : [days];
  });

  return {
    type,
    reviewRank,
    total: neighbours.length + 1,
    top,
    isInTop: reviewRank <= TOP_COUNT,
    topAverageReviews: Math.round(top.reduce((s, n) => s + n.reviewCount, 0) / top.length),
    areaAverageRating,
    newestReviewDays: daysSince(venue.newestReviewAt, now),
    topNewestReviewDays: median(topDays),
  };
}
