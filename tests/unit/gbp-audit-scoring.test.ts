import {
  AUDIT_ITEM_WEIGHTS,
  OWNER_ONLY_ITEM_IDS,
  calculateScore,
  inspectBusiness,
  type InspectableBusiness,
} from "@/lib/gbp-audit/scoring";

// A profile that passes everything we can see from public Google data.
const STRONG_BUSINESS: InspectableBusiness = {
  rating: 4.7,
  reviewCount: 288157,
  photoCount: 12,
  hasHours: true,
  website: "https://example.com/?utm_source=google&utm_medium=gbp",
  categories: ["shopping_mall", "clothing_store", "electronics_store"],
  description: "A large shopping centre with department stores and a cinema.",
  hasAttributes: true,
};

describe("inspectBusiness", () => {
  test("reports every item it could evaluate, pass or fail", () => {
    const result = inspectBusiness(STRONG_BUSINESS);

    // Nine items are answerable from public Places data.
    expect(result.inspected.size).toBe(9);
    expect(result.passed.size).toBe(9);
  });

  test("counts a failed check as inspected, not as unknown", () => {
    const result = inspectBusiness({ ...STRONG_BUSINESS, rating: 3.1 });

    expect(result.inspected.has("review-rating")).toBe(true);
    expect(result.passed.has("review-rating")).toBe(false);
  });

  test("fails the website check when the link carries no UTM tags", () => {
    const result = inspectBusiness({
      ...STRONG_BUSINESS,
      website: "https://thedubaimall.com/",
    });

    expect(result.inspected.has("website-link")).toBe(true);
    expect(result.passed.has("website-link")).toBe(false);
  });

  test("passes the website check when the link carries UTM tags", () => {
    const result = inspectBusiness({
      ...STRONG_BUSINESS,
      website:
        "https://www.malloftheemirates.com/en?utm_source=google&utm_medium=organic",
    });

    expect(result.passed.has("website-link")).toBe(true);
  });

  test("ignores the generic types Google attaches to every place", () => {
    const result = inspectBusiness({
      ...STRONG_BUSINESS,
      categories: ["establishment", "point_of_interest", "shopping_mall"],
    });

    // One real category: a primary exists, but there are no extra ones.
    expect(result.passed.has("primary-category")).toBe(true);
    expect(result.inspected.has("secondary-categories")).toBe(true);
    expect(result.passed.has("secondary-categories")).toBe(false);
  });

  test("leaves a business with no category data uninspected on categories", () => {
    const result = inspectBusiness({ ...STRONG_BUSINESS, categories: [] });

    expect(result.inspected.has("primary-category")).toBe(false);
    expect(result.inspected.has("secondary-categories")).toBe(false);
  });

  test("never inspects an item that only the profile owner can answer", () => {
    const result = inspectBusiness(STRONG_BUSINESS);

    for (const id of OWNER_ONLY_ITEM_IDS) {
      expect(result.inspected.has(id)).toBe(false);
    }
  });
});

describe("calculateScore", () => {
  test("scores against what was inspected, not the full checklist", () => {
    // One inspected item, and it passed — that is 100% of what we know.
    const score = calculateScore({
      passed: new Set(["review-rating"]),
      inspected: new Set(["review-rating"]),
    });

    expect(score).toBe(100);
  });

  test("does not count an unanswered item as a failure", () => {
    const everythingKnownPassed = calculateScore({
      passed: new Set(["review-rating", "review-count"]),
      inspected: new Set(["review-rating", "review-count"]),
    });

    expect(everythingKnownPassed).toBe(100);
  });

  test("weights items by importance rather than counting them equally", () => {
    // review-responses is weight 5, qa-section is weight 2.
    const heavyPassed = calculateScore({
      passed: new Set(["review-responses"]),
      inspected: new Set(["review-responses", "qa-section"]),
    });

    const expected = Math.round(
      (AUDIT_ITEM_WEIGHTS["review-responses"] /
        (AUDIT_ITEM_WEIGHTS["review-responses"] +
          AUDIT_ITEM_WEIGHTS["qa-section"])) *
        100,
    );
    expect(heavyPassed).toBe(expected);
  });

  test("returns null when nothing has been inspected yet", () => {
    const score = calculateScore({
      passed: new Set<string>(),
      inspected: new Set<string>(),
    });

    expect(score).toBeNull();
  });

  test("gives a strong real profile a strong score", () => {
    const { passed, inspected } = inspectBusiness(STRONG_BUSINESS);

    expect(calculateScore({ passed, inspected })).toBe(100);
  });

  test("does not punish Dubai Mall for checks nobody has answered", () => {
    // The real payload: great reviews and photos, no UTM, one category.
    const { passed, inspected } = inspectBusiness({
      rating: 4.7,
      reviewCount: 288157,
      photoCount: 10,
      hasHours: true,
      website: "https://thedubaimall.com/",
      categories: ["establishment", "point_of_interest", "shopping_mall"],
      description: "Huge shopping and leisure centre.",
      hasAttributes: true,
    });

    const score = calculateScore({ passed, inspected });

    // Two of nine checks fail (no UTM, no extra categories) — that is a good
    // profile with two fixes, not the 34% failing grade the old maths gave it.
    expect(score).not.toBeNull();
    expect(score as number).toBeGreaterThan(70);
  });
});

describe("calculateScore scoped to a subset of items", () => {
  test("ignores passed items that are outside the inspected set", () => {
    // A section score passes the whole checked set but only its own inspected
    // ids. Counting the outside passes inflated section scores past 100%.
    const score = calculateScore({
      passed: new Set(["review-rating", "photo-count", "hours-accurate"]),
      inspected: new Set(["review-rating"]),
    });

    expect(score).toBe(100);
  });
});
