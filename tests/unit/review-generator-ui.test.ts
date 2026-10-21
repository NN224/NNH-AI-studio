import {
  generateArabicReviewResponses,
  getArabicKeywordPhrase,
  getReviewGeneratorToneOptions,
  getReviewGeneratorUiCopy,
} from "@/lib/review-generator-ui";

describe("review-generator-ui", () => {
  it("returns Arabic UI copy for the Arabic locale", () => {
    const copy = getReviewGeneratorUiCopy("ar");

    expect(copy.heroHighlight).toBe("المراجعات");
    expect(copy.metadata.title).toContain("إنشاء الردود");
  });

  it("returns localized tone options", () => {
    expect(getReviewGeneratorToneOptions("ar")[0]?.label).toBe("احترافي");
    expect(getReviewGeneratorToneOptions("en")[0]?.label).toBe("Professional");
  });

  it("builds Arabic keyword phrases", () => {
    expect(getArabicKeywordPhrase(["service"], "negative")).toContain("الخدمة");
  });

  it("generates Arabic responses without English fallback", () => {
    const [response] = generateArabicReviewResponses({
      tone: "professional",
      reviewType: "positive",
      keywordPhrase: "مشاركتك لهذه التجربة الجميلة",
      businessName: "مطعمنا",
    });

    expect(response).toContain("مطعمنا");
    expect(response).toContain("شكر");
    expect(response).not.toContain("Thank");
  });
});
