/**
 * Scoring for the free Google Business Profile audit.
 *
 * The audit asks 20 questions. Public Google Places data can answer six of
 * them honestly; the rest describe things only the profile owner can see
 * (whether they reply to reviews, whether messaging is on, what their cover
 * photo is). See OWNER_ONLY_ITEM_IDS for the ones that look answerable but
 * are not.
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
 * Items a public lookup can never answer honestly — they need the owner's
 * connected profile.
 *
 * Some of these look answerable from a Places payload but are not, and each
 * one was checked against real businesses before being listed here:
 *
 * - nap-consistency compares listings across other directories, which one
 *   Places call cannot see.
 * - business-description would have to come from `editorial_summary`, but that
 *   is Google's own blurb, not the owner's. Four ordinary UAE businesses
 *   (clinic, law firm, garage, barber) returned none at all while landmarks
 *   returned one — so it would fail owners who wrote a description and pass
 *   landmarks that never did.
 * - secondary-categories cannot be counted from `types`: that is Google's
 *   place taxonomy, not the profile's category list. Dubai Mall reports a
 *   single type despite being a large profile.
 * - attributes are exposed inconsistently and mostly for food service. A
 *   barber shop returned none, which says nothing about what its owner filled
 *   in.
 */
export const OWNER_ONLY_ITEM_IDS: readonly string[] = [
  "business-name",
  "nap-consistency",
  "business-description",
  "secondary-categories",
  "profile-photo",
  "cover-photo",
  "photo-variety",
  "review-responses",
  "qa-section",
  "google-posts",
  "special-hours",
  "products-services",
  "attributes",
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

export interface InspectableBusiness {
  rating?: number | null;
  reviewCount?: number | null;
  photoCount?: number | null;
  hasHours?: boolean;
  website?: string | null;
  categories?: string[];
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

  // Categories are a positive-signal check only. A real type means the primary
  // category is set; seeing none means Google did not map this profile's
  // category, which is not the same as the owner leaving it blank — a Dubai
  // law firm reports no real type at all.
  if (business.categories !== undefined) {
    if (realCategories(business.categories).length >= 1) {
      record("primary-category", true);
    }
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
