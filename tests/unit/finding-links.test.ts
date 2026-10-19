import { describe, expect, test } from "@jest/globals";
import {
  getFindingActionHref,
  resolveFindingActionHref,
  FINDING_PATH_MAP,
} from "@/app/(dashboard)/dashboard/locations/[id]/audit/_lib/finding-links";

describe("finding-links mapping", () => {
  const locationId = "loc-123";

  test("maps profile fields to /dashboard/locations/{id}/profile", () => {
    const profileKeys = [
      "description",
      "expand-description",
      "add-description",
      "hours",
      "add-hours",
      "hours-set",
      "hours_set",
      "phone",
      "add-phone",
      "website",
      "websiteUrl",
      "add-website",
      "category",
      "categories",
      "primaryCategory",
      "additionalCategories",
      "add-category",
      "add-additional-categories",
      "social",
      "social-links",
      "social_links",
      "socialProfiles",
      "connect-socials",
      "address",
      "add-address",
      "service-area",
      "add-service-area",
      "basic-info",
    ];

    for (const key of profileKeys) {
      expect(getFindingActionHref(key, locationId)).toBe(
        `/dashboard/locations/${locationId}/profile`,
      );
    }
  });

  test("maps attributes to /dashboard/locations/{id}/attributes", () => {
    expect(getFindingActionHref("attributes", locationId)).toBe(
      `/dashboard/locations/${locationId}/attributes`,
    );
    expect(getFindingActionHref("attribute", locationId)).toBe(
      `/dashboard/locations/${locationId}/attributes`,
    );
  });

  test("maps reviews and unanswered replies to /dashboard/locations/{id}/reviews", () => {
    const reviewKeys = [
      "reviews",
      "review",
      "negative-unreplied",
      "negative_unreplied",
      "unreplied-reviews",
      "unreplied_reviews",
      "unanswered-replies",
      "unanswered_replies",
      "average-rating",
      "average_rating",
      "negative-reviews",
      "negative_reviews",
    ];

    for (const key of reviewKeys) {
      expect(getFindingActionHref(key, locationId)).toBe(
        `/dashboard/locations/${locationId}/reviews`,
      );
    }
  });

  test("maps new-reviews-30d and review-count to #get-reviews on audit page", () => {
    const getReviewsKeys = [
      "review-count",
      "review_count",
      "new-reviews-30d",
      "new_reviews_30d",
    ];

    for (const key of getReviewsKeys) {
      expect(getFindingActionHref(key, locationId)).toBe(
        `/dashboard/locations/${locationId}/audit#get-reviews`,
      );
    }
  });

  test("maps photos to /dashboard/locations/{id}/media", () => {
    const photoKeys = [
      "photos",
      "photo",
      "photo-count",
      "photo_count",
      "last-photo",
      "last_photo",
      "media",
      "add-logo",
      "add-cover",
      "branding",
    ];

    for (const key of photoKeys) {
      expect(getFindingActionHref(key, locationId)).toBe(
        `/dashboard/locations/${locationId}/media`,
      );
    }
  });

  test("maps posts to /dashboard/locations/{id}/posts", () => {
    const postKeys = ["posts", "post", "last-post", "last_post"];

    for (const key of postKeys) {
      expect(getFindingActionHref(key, locationId)).toBe(
        `/dashboard/locations/${locationId}/posts`,
      );
    }
  });

  test("maps performance and keywords to /dashboard/locations/{id}/insights?tab=performance", () => {
    const performanceKeys = [
      "performance",
      "keywords",
      "keyword",
      "views-trend",
      "views_trend",
    ];

    for (const key of performanceKeys) {
      expect(getFindingActionHref(key, locationId)).toBe(
        `/dashboard/locations/${locationId}/insights?tab=performance`,
      );
    }
  });

  test("returns null when no mapping exists", () => {
    expect(getFindingActionHref("last-sync", locationId)).toBeNull();
    expect(getFindingActionHref("unknown-check", locationId)).toBeNull();
    expect(getFindingActionHref("", locationId)).toBeNull();
    expect(getFindingActionHref(null, locationId)).toBeNull();
    expect(getFindingActionHref(undefined, locationId)).toBeNull();
  });

  test("resolves action href with fallback precedence: id -> field -> category", () => {
    // ID match wins
    expect(
      resolveFindingActionHref({
        id: "last-post",
        category: "reviews",
        locationId,
      }),
    ).toBe(`/dashboard/locations/${locationId}/posts`);

    // Field match when ID has no mapping
    expect(
      resolveFindingActionHref({
        id: "some-custom-check",
        field: "phone",
        locationId,
      }),
    ).toBe(`/dashboard/locations/${locationId}/profile`);

    // Category match when ID and field have no mapping
    expect(
      resolveFindingActionHref({
        id: "custom-check-2",
        category: "attributes",
        locationId,
      }),
    ).toBe(`/dashboard/locations/${locationId}/attributes`);

    // Null when nothing matches
    expect(
      resolveFindingActionHref({
        id: "last-sync",
        category: "sync",
        locationId,
      }),
    ).toBeNull();
  });

  test("encodes locationId properly in resulting URL", () => {
    expect(getFindingActionHref("last-post", "loc 123/special")).toBe(
      "/dashboard/locations/loc%20123%2Fspecial/posts",
    );
  });
});
