import type { TemplateContent } from "@/lib/db/schema";

export const BULK_THANKS_MAX = 50;

interface StarOnlyCandidate {
  isReplied: boolean | null;
  comment: string | null;
  starRating: number | null;
}

/** A star-only review is unreplied, has no written comment, and is 3 stars or more. */
export function isBulkThanksEligible(review: StarOnlyCandidate): boolean {
  return (
    review.isReplied !== true &&
    (review.comment ?? "").trim() === "" &&
    (review.starRating ?? 0) >= 3
  );
}

interface ThanksTemplateCandidate {
  locationId: string | null;
  minRating: number;
  maxRating: number;
  targetSentiment: string;
  content: TemplateContent;
}

/** First default template for 4-5 stars with a variant that needs no per-review variables; this location's first. */
export function pickThanksTemplate(
  templates: ThanksTemplateCandidate[],
  locationId: string,
  locale: string,
): string | null {
  const fits = templates.filter(
    (t) =>
      t.minRating <= 4 && t.maxRating >= 5 && t.targetSentiment !== "negative",
  );
  const ordered = [
    ...fits.filter((t) => t.locationId === locationId),
    ...fits.filter((t) => t.locationId !== locationId),
  ];
  for (const template of ordered) {
    const variant = (template.content[locale] ?? []).find(
      (v) => v.trim() !== "" && !v.includes("{{"),
    );
    if (variant !== undefined) return variant.trim();
  }
  return null;
}
