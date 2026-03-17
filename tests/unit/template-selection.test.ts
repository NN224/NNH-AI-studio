import {
  compareTemplatesForReview,
  getConflictingTemplateSentiments,
  sortTemplatesForReview,
} from "@/lib/reviews/template-selection";
import type { ReviewTemplate } from "@/lib/db/schema";

function buildTemplate(overrides: Partial<ReviewTemplate>): ReviewTemplate {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    profileId: overrides.profileId ?? crypto.randomUUID(),
    locationId: overrides.locationId ?? null,
    name: overrides.name ?? "Template",
    description: overrides.description ?? null,
    minRating: overrides.minRating ?? 1,
    maxRating: overrides.maxRating ?? 5,
    targetSentiment: overrides.targetSentiment ?? "all",
    content: overrides.content ?? { en: ["Thanks for your review"] },
    isDefault: overrides.isDefault ?? false,
    isActive: overrides.isActive ?? true,
    usageCount: overrides.usageCount ?? 0,
    lastUsedAt: overrides.lastUsedAt ?? null,
    createdAt: overrides.createdAt ?? new Date("2025-01-01T00:00:00.000Z"),
    updatedAt: overrides.updatedAt ?? new Date("2025-01-01T00:00:00.000Z"),
  };
}

describe("template selection helpers", () => {
  it('treats "all" defaults as conflicting with every sentiment', () => {
    expect(getConflictingTemplateSentiments("all")).toEqual([
      "positive",
      "negative",
      "neutral",
      "all",
    ]);
  });

  it("prefers exact location and exact sentiment matches over global fallbacks", () => {
    const globalTemplate = buildTemplate({
      name: "Global default",
      locationId: null,
      minRating: 4,
      maxRating: 5,
      targetSentiment: "all",
      isDefault: true,
      usageCount: 50,
    });
    const exactTemplate = buildTemplate({
      name: "Location positive",
      locationId: "location-1",
      minRating: 5,
      maxRating: 5,
      targetSentiment: "positive",
      isDefault: false,
      usageCount: 1,
    });

    const ranked = sortTemplatesForReview([globalTemplate, exactTemplate], {
      locationId: "location-1",
      rating: 5,
      sentiment: "positive",
    });

    expect(ranked[0]?.name).toBe("Location positive");
  });

  it("prefers exact sentiment over all when location scope is the same", () => {
    const allTemplate = buildTemplate({
      name: "All sentiment",
      locationId: "location-1",
      minRating: 4,
      maxRating: 5,
      targetSentiment: "all",
      isDefault: true,
    });
    const positiveTemplate = buildTemplate({
      name: "Positive sentiment",
      locationId: "location-1",
      minRating: 4,
      maxRating: 5,
      targetSentiment: "positive",
      isDefault: false,
    });

    expect(
      compareTemplatesForReview(allTemplate, positiveTemplate, {
        locationId: "location-1",
        rating: 5,
        sentiment: "positive",
      }),
    ).toBeGreaterThan(0);
  });

  it("prefers tighter rating ranges when everything else matches", () => {
    const broadTemplate = buildTemplate({
      name: "Broad",
      locationId: "location-1",
      minRating: 4,
      maxRating: 5,
      targetSentiment: "positive",
      isDefault: true,
    });
    const exactTemplate = buildTemplate({
      name: "Exact",
      locationId: "location-1",
      minRating: 5,
      maxRating: 5,
      targetSentiment: "positive",
      isDefault: false,
    });

    const ranked = sortTemplatesForReview([broadTemplate, exactTemplate], {
      locationId: "location-1",
      rating: 5,
      sentiment: "positive",
    });

    expect(ranked[0]?.name).toBe("Exact");
  });
});
