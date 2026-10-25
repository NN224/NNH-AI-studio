import { describe, expect, test } from "@jest/globals";
import { getFindingActionHref } from "@/lib/audit/finding-links";

describe("finding-links mapping", () => {
  const locationId = "loc-123";

  test("maps profile fields to their section on /dashboard/locations/{id}/profile", () => {
    const sectionByKey: Record<string, string> = {
      description: "description",
      "expand-description": "description",
      "add-description": "description",
      hours: "hours",
      "add-hours": "hours",
      "hours-set": "hours",
      hours_set: "hours",
      phone: "basic-info",
      "add-phone": "basic-info",
      website: "basic-info",
      websiteUrl: "basic-info",
      "add-website": "basic-info",
      category: "basic-info",
      categories: "basic-info",
      primaryCategory: "basic-info",
      additionalCategories: "basic-info",
      "add-category": "basic-info",
      "add-additional-categories": "basic-info",
      "basic-info": "basic-info",
      social: "social",
      "social-links": "social",
      social_links: "social",
      socialProfiles: "social",
      "connect-socials": "social",
      address: "location",
      "add-address": "location",
      "service-area": "location",
      "add-service-area": "location",
    };

    for (const [key, section] of Object.entries(sectionByKey)) {
      expect(getFindingActionHref(key, locationId)).toBe(
        `/dashboard/locations/${locationId}/profile#${section}`,
      );
    }
  });

  test("maps attributes to the attributes section of the profile tab", () => {
    expect(getFindingActionHref("attributes", locationId)).toBe(
      `/dashboard/locations/${locationId}/profile#attributes`,
    );
    expect(getFindingActionHref("attribute", locationId)).toBe(
      `/dashboard/locations/${locationId}/profile#attributes`,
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

  test("maps new-reviews-30d and review-count to the reviews tab", () => {
    const getReviewsKeys = [
      "review-count",
      "review_count",
      "new-reviews-30d",
      "new_reviews_30d",
    ];

    for (const key of getReviewsKeys) {
      expect(getFindingActionHref(key, locationId)).toBe(
        `/dashboard/locations/${locationId}/reviews`,
      );
    }
  });

  test("maps photos to the photos section of the profile tab", () => {
    const photoKeys = [
      "photos",
      "photo",
      "photo-count",
      "photo_count",
      "last-photo",
      "last_photo",
      "media",
    ];

    for (const key of photoKeys) {
      expect(getFindingActionHref(key, locationId)).toBe(
        `/dashboard/locations/${locationId}/profile#photos`,
      );
    }
  });

  test("maps logo and cover findings to the branding block of the profile tab", () => {
    for (const key of ["add-logo", "add-cover", "branding"]) {
      expect(getFindingActionHref(key, locationId)).toBe(
        `/dashboard/locations/${locationId}/profile#branding`,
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

  test("encodes locationId properly in resulting URL", () => {
    expect(getFindingActionHref("last-post", "loc 123/special")).toBe(
      "/dashboard/locations/loc%20123%2Fspecial/posts",
    );
  });
});
