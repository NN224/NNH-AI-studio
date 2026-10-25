import { parseTranslatedComment } from "@/lib/reviews/parse-translated-comment";
import { getReviewsVerdict } from "@/lib/reviews/review-verdict";
import {
  isBulkThanksEligible,
  pickThanksTemplate,
} from "@/lib/reviews/star-only";

describe("parseTranslatedComment", () => {
  it("returns plain comments untouched", () => {
    expect(parseTranslatedComment("Great food")).toEqual({
      text: "Great food",
      original: null,
    });
  });

  it("splits the English Google block", () => {
    expect(
      parseTranslatedComment(
        "(Translated by Google) Lovely evening\n\n(Original)\nEen heerlijke avond",
      ),
    ).toEqual({ text: "Lovely evening", original: "Een heerlijke avond" });
  });

  it("splits the Arabic Google block", () => {
    expect(
      parseTranslatedComment(
        "(ترجمة من Google) Nice place (النص الأصلي) مكان جميل",
      ),
    ).toEqual({ text: "Nice place", original: "مكان جميل" });
  });

  it("never exposes a marker when a part is missing", () => {
    expect(parseTranslatedComment("(Translated by Google) Only this")).toEqual({
      text: "Only this",
      original: null,
    });
    expect(
      parseTranslatedComment("(Translated by Google) Text (Original)  "),
    ).toEqual({ text: "Text", original: null });
  });
});

describe("getReviewsVerdict", () => {
  it("prefers low-star, then other unreplied, then clear", () => {
    expect(getReviewsVerdict({ lowStarUnreplied: 3, unreplied: 9 })).toEqual({
      kind: "low_star",
      count: 3,
    });
    expect(getReviewsVerdict({ lowStarUnreplied: 0, unreplied: 9 })).toEqual({
      kind: "other",
      count: 9,
    });
    expect(getReviewsVerdict({ lowStarUnreplied: 0, unreplied: 0 })).toEqual({
      kind: "clear",
    });
  });
});

describe("bulk thanks filtering", () => {
  const base = { isReplied: false, comment: null, starRating: 5 };
  it("accepts unreplied star-only reviews of 3+ stars", () => {
    expect(isBulkThanksEligible(base)).toBe(true);
    expect(
      isBulkThanksEligible({ ...base, comment: "  ", starRating: 3 }),
    ).toBe(true);
  });
  it("rejects replied, written, and 1-2 star reviews", () => {
    expect(isBulkThanksEligible({ ...base, isReplied: true })).toBe(false);
    expect(isBulkThanksEligible({ ...base, comment: "Nice" })).toBe(false);
    expect(isBulkThanksEligible({ ...base, starRating: 2 })).toBe(false);
  });
});

describe("pickThanksTemplate", () => {
  const t = (
    over: Partial<Parameters<typeof pickThanksTemplate>[0][number]>,
  ) => ({
    locationId: null,
    minRating: 1,
    maxRating: 5,
    targetSentiment: "all",
    content: { en: ["Thanks {{first_name}}", "Thanks!"] },
    ...over,
  });
  it("skips variants that need variables and prefers the location's template", () => {
    expect(
      pickThanksTemplate(
        [t({}), t({ locationId: "loc", content: { en: ["Local thanks"] } })],
        "loc",
        "en",
      ),
    ).toBe("Local thanks");
    expect(pickThanksTemplate([t({})], "loc", "en")).toBe("Thanks!");
  });
  it("returns null when nothing fits", () => {
    expect(
      pickThanksTemplate([t({ targetSentiment: "negative" })], "loc", "en"),
    ).toBeNull();
    expect(pickThanksTemplate([t({})], "loc", "ar")).toBeNull();
  });
});
