import { describe, expect, it } from "@jest/globals";
import { buildReviews, reviewTotals } from "@/scripts/demo-data/build-reviews";
import { DEMO_VENUES } from "@/scripts/demo-data/venues";
import { decideBusinessType } from "@/lib/business-dna/business-type";

const NOW = new Date("2026-11-17T09:00:00.000Z");

describe("demo seed fixtures", () => {
  it.each(DEMO_VENUES.map((v) => [v.slug, v] as const))(
    "%s: reviews average within 0.1 of the target, in the count range",
    (_slug, venue) => {
      const reviews = buildReviews(venue.slug, venue.reviews, NOW);
      const totals = reviewTotals(reviews);
      expect(reviews).toHaveLength(venue.reviews.count);
      expect(venue.reviews.count).toBeGreaterThanOrEqual(40);
      expect(venue.reviews.count).toBeLessThanOrEqual(160);
      expect(
        Math.abs(Number(totals.averageRating) - venue.reviews.targetAverage),
      ).toBeLessThanOrEqual(0.1);
    },
  );

  it.each(DEMO_VENUES.map((v) => [v.slug, v] as const))(
    "%s: no review in the future or older than 14 months, newest first",
    (_slug, venue) => {
      const reviews = buildReviews(venue.slug, venue.reviews, NOW);
      const oldest = NOW.getTime() - 430 * 86_400_000;
      for (const r of reviews) {
        expect(r.reviewDate.getTime()).toBeLessThan(NOW.getTime());
        expect(r.reviewDate.getTime()).toBeGreaterThan(oldest);
      }
      const times = reviews.map((r) => r.reviewDate.getTime());
      expect([...times].sort((a, b) => b - a)).toEqual(times);
    },
  );

  it.each(DEMO_VENUES.map((v) => [v.slug, v] as const))(
    "%s: the newest 6 to 10 are unreplied, two of them low-star; most older ones replied",
    (_slug, venue) => {
      const reviews = buildReviews(venue.slug, venue.reviews, NOW);
      const featured = reviews.filter((r) => r.featured);
      expect(featured.length).toBeGreaterThanOrEqual(6);
      expect(featured.length).toBeLessThanOrEqual(10);
      expect(reviews.slice(0, featured.length).every((r) => r.featured)).toBe(
        true,
      );
      expect(featured.every((r) => !r.isReplied && r.reply === null)).toBe(
        true,
      );
      expect(
        featured.filter((r) => r.starRating <= 2).length,
      ).toBeGreaterThanOrEqual(2);
      const older = reviews.filter((r) => !r.featured);
      const repliedShare =
        older.filter((r) => r.isReplied).length / older.length;
      expect(repliedShare).toBeGreaterThan(0.55);
      expect(repliedShare).toBeLessThan(0.9);
      expect(older.every((r) => r.isReplied === (r.reply !== null))).toBe(true);
    },
  );

  it("about a quarter of the written reviews are in Arabic and some have no text", () => {
    const all = DEMO_VENUES.flatMap((v) =>
      buildReviews(v.slug, v.reviews, NOW),
    );
    const written = all.filter((r) => r.comment !== null);
    const arabic = written.filter((r) => /[؀-ۿ]/.test(r.comment ?? ""));
    expect(arabic.length / written.length).toBeGreaterThan(0.15);
    expect(arabic.length / written.length).toBeLessThan(0.35);
    expect(all.length - written.length).toBeGreaterThan(20);
  });

  it("is the same on a second run of the same day", () => {
    const v = DEMO_VENUES[0];
    expect(buildReviews(v.slug, v.reviews, NOW)).toEqual(
      buildReviews(v.slug, v.reviews, NOW),
    );
  });

  it("gives each venue the business type its categories call for", () => {
    const types = DEMO_VENUES.map((v) =>
      decideBusinessType({
        categories: {
          primaryCategory: {
            name: `categories/${v.primaryCategory.id}`,
            displayName: v.primaryCategory.displayName,
          },
          additionalCategories: v.additionalCategories.map((c) => ({
            name: `categories/${c.id}`,
            displayName: c.displayName,
          })),
        },
      }),
    );
    expect(types).toEqual([
      "nightclub",
      "restaurant",
      "cafe",
      "beauty_salon",
      "fitness",
    ]);
  });

  it("keeps posts within 3 months with the intended last-post gaps", () => {
    const latest = DEMO_VENUES.map((v) =>
      Math.min(...v.posts.map((p) => p.daysAgo)),
    );
    expect(latest.filter((d) => d >= 2 && d <= 6)).toHaveLength(3);
    expect(latest.filter((d) => d >= 20 && d <= 24)).toHaveLength(2);
    for (const v of DEMO_VENUES) {
      expect(v.posts.length).toBeGreaterThanOrEqual(6);
      expect(v.posts.length).toBeLessThanOrEqual(10);
      expect(Math.max(...v.posts.map((p) => p.daysAgo))).toBeLessThanOrEqual(
        92,
      );
      expect(v.description.length).toBeGreaterThanOrEqual(250);
    }
  });
});
