export type ReviewsVerdict =
  | { kind: "low_star"; count: number }
  | { kind: "other"; count: number }
  | { kind: "clear" };

/** Picks the message at the top of the Reviews tab from the unreplied counts. */
export function getReviewsVerdict(counts: {
  lowStarUnreplied: number;
  unreplied: number;
}): ReviewsVerdict {
  if (counts.lowStarUnreplied > 0) {
    return { kind: "low_star", count: counts.lowStarUnreplied };
  }
  if (counts.unreplied > 0) return { kind: "other", count: counts.unreplied };
  return { kind: "clear" };
}
