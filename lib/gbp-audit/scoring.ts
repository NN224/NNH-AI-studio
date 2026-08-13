/**
 * Scoring for the free Google Business Profile audit.
 *
 * The audit asks 20 questions. Public Google Places data can answer nine of
 * them; the rest describe things only the profile owner can see (whether they
 * reply to reviews, whether messaging is on, what their cover photo is).
 *
 * The distinction that matters here is between *failed* and *unknown*. An
 * unanswered question is not a failure, so it stays out of the score entirely
 * — otherwise a strong profile is handed a failing grade the moment it loads,
 * before the visitor has told us anything.
 */

export const AUDIT_ITEM_WEIGHTS: Readonly<Record<string, number>> = {
  // Profile Basics
  "business-name": 5,
  "primary-category": 5,
  "secondary-categories": 3,
  "business-description": 4,
  "nap-consistency": 5,
  // Visual Content
  "profile-photo": 4,
  "cover-photo": 3,
  "photo-count": 4,
  "photo-variety": 3,
  // Reviews & Engagement
  "review-count": 4,
  "review-rating": 4,
  "review-responses": 5,
  "qa-section": 2,
  // Activity & Updates
  "google-posts": 4,
  "hours-accurate": 5,
  "special-hours": 3,
  "products-services": 3,
  // Advanced Optimization
  attributes: 3,
  "website-link": 4,
  messaging: 2,
  "booking-link": 2,
};

/**
 * Items a public lookup can never answer — they need the owner's connected
 * profile. NAP consistency is here because it compares listings across other
 * directories, which one Places call cannot see.
 */
export const OWNER_ONLY_ITEM_IDS: readonly string[] = [
  "business-name",
  "nap-consistency",
  "profile-photo",
  "cover-photo",
  "photo-variety",
  "review-responses",
  "qa-section",
  "google-posts",
  "special-hours",
  "products-services",
  "messaging",
  "booking-link",
];

/** Types Google attaches to virtually every place — not real categories. */
const GENERIC_PLACE_TYPES: readonly string[] = [
  "establishment",
  "point_of_interest",
  "premise",
  "geocode",
];

const MIN_REVIEWS = 20;
const MIN_RATING = 4.0;
const MIN_PHOTOS = 10;
const MIN_TOTAL_CATEGORIES = 3; // a primary plus at least two more

export interface InspectableBusiness {
  rating?: number | null;
  reviewCount?: number | null;
  photoCount?: number | null;
  hasHours?: boolean;
  website?: string | null;
  categories?: string[];
  description?: string | null;
  hasAttributes?: boolean;
}

export interface InspectionResult {
  /** Items we could evaluate — whether they passed or failed. */
  inspected: Set<string>;
  /** The subset of inspected items that passed. */
  passed: Set<string>;
}

function hasUtmTracking(website: string): boolean {
  return website.toLowerCase().includes("utm_");
}

function realCategories(categories: string[]): string[] {
  return categories.filter((type) => !GENERIC_PLACE_TYPES.includes(type));
}

/**
 * Work out what public Google data says about a business.
 *
 * A check is only recorded when the underlying data was actually present. A
 * missing rating means we do not know the rating — not that the rating is bad.
 */
export function inspectBusiness(
  business: InspectableBusiness,
): InspectionResult {
  const inspected = new Set<string>();
  const passed = new Set<string>();

  const record = (id: string, didPass: boolean): void => {
    inspected.add(id);
    if (didPass) passed.add(id);
  };

  if (business.rating !== undefined && business.rating !== null) {
    record("review-rating", business.rating >= MIN_RATING);
  }

  if (business.reviewCount !== undefined && business.reviewCount !== null) {
    record("review-count", business.reviewCount >= MIN_REVIEWS);
  }

  if (business.photoCount !== undefined && business.photoCount !== null) {
    record("photo-count", business.photoCount >= MIN_PHOTOS);
  }

  if (business.hasHours !== undefined) {
    record("hours-accurate", business.hasHours);
  }

  if (business.website !== undefined && business.website !== null) {
    // The item asks for a working link *with* UTM tracking, so a bare link
    // is a real miss rather than a pass.
    record(
      "website-link",
      business.website !== "" && hasUtmTracking(business.website),
    );
  }

  if (business.categories !== undefined && business.categories.length > 0) {
    const real = realCategories(business.categories);
    record("primary-category", real.length >= 1);
    record("secondary-categories", real.length >= MIN_TOTAL_CATEGORIES);
  }

  if (business.description !== undefined && business.description !== null) {
    record("business-description", business.description.trim() !== "");
  }

  if (business.hasAttributes !== undefined) {
    record("attributes", business.hasAttributes);
  }

  return { inspected, passed };
}

export interface ScoreInput {
  passed: Set<string>;
  inspected: Set<string>;
}

const sumWeights = (ids: Iterable<string>): number => {
  let total = 0;
  for (const id of ids) {
    total += AUDIT_ITEM_WEIGHTS[id] ?? 0;
  }
  return total;
};

/**
 * Score as a percentage of what is actually known.
 *
 * @returns 0–100, or null when nothing has been inspected and any number
 *          would be an invention.
 */
export function calculateScore({
  passed,
  inspected,
}: ScoreInput): number | null {
  const possible = sumWeights(inspected);
  if (possible === 0) return null;

  // Only credit passes for items in this inspected set. Callers scoring one
  // section hand over the full checked set, and counting the rest of the
  // checklist against a single section pushed its score over 100%.
  const relevantPasses = [...inspected].filter((id) => passed.has(id));
  const earned = sumWeights(relevantPasses);

  return Math.round((earned / possible) * 100);
}
