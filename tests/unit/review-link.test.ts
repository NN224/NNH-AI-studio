import { describe, expect, test } from "@jest/globals";
import { buildReviewUrl } from "@/lib/locations/review-link";

describe("buildReviewUrl", () => {
  test("returns null for non-object or null metadata", () => {
    expect(buildReviewUrl(null)).toBeNull();
    expect(buildReviewUrl(undefined)).toBeNull();
    expect(buildReviewUrl("string")).toBeNull();
    expect(buildReviewUrl(123)).toBeNull();
    expect(buildReviewUrl([])).toBeNull();
    expect(buildReviewUrl({})).toBeNull();
  });

  test("returns metadata.newReviewUri when it is a valid https URL", () => {
    const uri =
      "https://search.google.com/local/writereview?placeid=ChIJ123456789";
    expect(buildReviewUrl({ newReviewUri: uri })).toBe(uri);
  });

  test("prefers newReviewUri over placeId when both exist and newReviewUri is https", () => {
    const uri = "https://search.google.com/local/writereview?placeid=ChIJ_NEW";
    expect(buildReviewUrl({ newReviewUri: uri, placeId: "ChIJ_OLD" })).toBe(
      uri,
    );
  });

  test("falls back to placeId when newReviewUri is not https", () => {
    expect(
      buildReviewUrl({
        newReviewUri:
          "http://search.google.com/local/writereview?placeid=ChIJ123",
        placeId: "ChIJ123",
      }),
    ).toBe("https://search.google.com/local/writereview?placeid=ChIJ123");
  });

  test("falls back to placeId when newReviewUri is not a valid URL", () => {
    expect(
      buildReviewUrl({
        newReviewUri: "not-a-valid-url",
        placeId: "ChIJ456",
      }),
    ).toBe("https://search.google.com/local/writereview?placeid=ChIJ456");
  });

  test("builds Google write review link from placeId when non-empty string", () => {
    expect(buildReviewUrl({ placeId: "ChIJR123" })).toBe(
      "https://search.google.com/local/writereview?placeid=ChIJR123",
    );
  });

  test("encodes special characters in placeId", () => {
    expect(buildReviewUrl({ placeId: "ChIJ/with spaces & symbols?" })).toBe(
      `https://search.google.com/local/writereview?placeid=${encodeURIComponent("ChIJ/with spaces & symbols?")}`,
    );
  });

  test("returns null when placeId is empty or whitespace only", () => {
    expect(buildReviewUrl({ placeId: "" })).toBeNull();
    expect(buildReviewUrl({ placeId: "   " })).toBeNull();
  });

  test("returns null when newReviewUri is invalid and placeId is missing", () => {
    expect(buildReviewUrl({ newReviewUri: "invalid" })).toBeNull();
    expect(buildReviewUrl({ newReviewUri: "http://example.com" })).toBeNull();
  });
});
