import { describe, expect, it } from "@jest/globals";
import {
  selectReviewsToEmail,
  buildReviewAlertEmail,
  type ReviewAlertItem,
} from "@/lib/notifications/review-alerts";

describe("selectReviewsToEmail", () => {
  const now = new Date("2026-10-19T12:00:00.000Z");

  const createReview = (
    id: string,
    starRating: number,
    hoursAgo: number,
    comment = "Good service",
  ): ReviewAlertItem => ({
    id,
    reviewerName: `User ${id}`,
    starRating,
    comment,
    reviewDate: new Date(now.getTime() - hoursAgo * 60 * 60 * 1000),
  });

  it("applies 48-hour cutoff: keeps reviews within last 48 hours and excludes older", () => {
    const reviews: ReviewAlertItem[] = [
      createReview("r1", 5, 2), // 2 hours ago -> kept
      createReview("r2", 5, 47), // 47 hours ago -> kept
      createReview("r3", 5, 49), // 49 hours ago -> excluded
      createReview("r4", 1, 100), // 100 hours ago -> excluded
    ];

    const settings = {
      urgentReviews: ["email"],
      newReviews: ["email"],
    };

    const result = selectReviewsToEmail(reviews, settings, now);

    expect(result.totalCount).toBe(2);
    expect(result.reviews.map((r) => r.id)).toEqual(["r1", "r2"]);
  });

  it("applies urgent vs new channel rules", () => {
    const reviews: ReviewAlertItem[] = [
      createReview("r1", 1, 1),
      createReview("r2", 2, 2),
      createReview("r3", 3, 3),
      createReview("r4", 4, 4),
      createReview("r5", 5, 5),
    ];

    // Case 1: urgent only (1-2 star alerts via email, 3-5 in-app)
    const urgentOnlySettings = {
      urgentReviews: ["email"],
      newReviews: ["in-app"],
    };
    const urgentResult = selectReviewsToEmail(reviews, urgentOnlySettings, now);
    expect(urgentResult.reviews.map((r) => r.id)).toEqual(["r1", "r2"]);

    // Case 2: new only (1-2 star push only, 3-5 star email)
    const newOnlySettings = {
      urgentReviews: ["push"],
      newReviews: ["email"],
    };
    const newResult = selectReviewsToEmail(reviews, newOnlySettings, now);
    expect(newResult.reviews.map((r) => r.id)).toEqual(["r3", "r4", "r5"]);
  });

  it("sorts by lowest rating first, then newest date", () => {
    const reviews: ReviewAlertItem[] = [
      createReview("five-star", 5, 1),
      createReview("one-star-old", 1, 10),
      createReview("one-star-new", 1, 2),
      createReview("two-star", 2, 4),
      createReview("four-star", 4, 3),
    ];

    const settings = {
      urgentReviews: ["email"],
      newReviews: ["email"],
    };

    const result = selectReviewsToEmail(reviews, settings, now);

    expect(result.reviews.map((r) => r.id)).toEqual([
      "one-star-new",
      "one-star-old",
      "two-star",
      "four-star",
      "five-star",
    ]);
  });

  it("caps result list at 5 reviews while returning correct totalCount", () => {
    const reviews: ReviewAlertItem[] = [
      createReview("r1", 1, 1),
      createReview("r2", 1, 2),
      createReview("r3", 2, 3),
      createReview("r4", 3, 4),
      createReview("r5", 4, 5),
      createReview("r6", 5, 6),
      createReview("r7", 5, 7),
    ];

    const settings = {
      urgentReviews: ["email"],
      newReviews: ["email"],
    };

    const result = selectReviewsToEmail(reviews, settings, now);

    expect(result.totalCount).toBe(7);
    expect(result.reviews).toHaveLength(5);
    expect(result.reviews.map((r) => r.id)).toEqual([
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
    ]);
  });
});

describe("buildReviewAlertEmail", () => {
  const sampleReview: ReviewAlertItem = {
    id: "rev-1",
    reviewerName: "John Doe",
    starRating: 1,
    comment: "Horrible experience!",
    reviewDate: new Date("2026-10-19T10:00:00.000Z"),
  };

  it("escapes HTML in comments and reviewer names preventing XSS", () => {
    const xssReview: ReviewAlertItem = {
      id: "xss-1",
      reviewerName: '<script>alert("hacked name")</script>',
      starRating: 1,
      comment: '<script>alert("xss")</script><img src=x onerror=alert(1)>',
      reviewDate: new Date("2026-10-19T10:00:00.000Z"),
    };

    const email = buildReviewAlertEmail({
      ownerName: "Owner",
      locationName: "Test Location",
      reviews: [xssReview],
      totalCount: 1,
      locationId: "loc-123",
    });

    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;",
    );
    expect(email.html).toContain("&lt;img src=x onerror=alert(1)&gt;");
  });

  it("sets urgent subject for 1-star and 2-star reviews", () => {
    const email1 = buildReviewAlertEmail({
      ownerName: "Owner",
      locationName: "Acme Cafe",
      reviews: [sampleReview],
      totalCount: 1,
      locationId: "loc-123",
    });
    expect(email1.subject).toBe("New 1-star review for Acme Cafe");

    const email2 = buildReviewAlertEmail({
      ownerName: "Owner",
      locationName: "Acme Cafe",
      reviews: [{ ...sampleReview, starRating: 2 }],
      totalCount: 1,
      locationId: "loc-123",
    });
    expect(email2.subject).toBe("New 2-star review for Acme Cafe");
  });

  it("sets count subject when all reviews are 3-5 stars", () => {
    const emailSingle = buildReviewAlertEmail({
      ownerName: "Owner",
      locationName: "Acme Cafe",
      reviews: [{ ...sampleReview, starRating: 5 }],
      totalCount: 1,
      locationId: "loc-123",
    });
    expect(emailSingle.subject).toBe("1 new review for Acme Cafe");

    const emailMultiple = buildReviewAlertEmail({
      ownerName: "Owner",
      locationName: "Acme Cafe",
      reviews: [
        { ...sampleReview, id: "1", starRating: 4 },
        { ...sampleReview, id: "2", starRating: 5 },
      ],
      totalCount: 2,
      locationId: "loc-123",
    });
    expect(emailMultiple.subject).toBe("2 new reviews for Acme Cafe");
  });

  it("shows 'and N more' when totalCount exceeds the list", () => {
    const email = buildReviewAlertEmail({
      ownerName: "Owner",
      locationName: "Acme Cafe",
      reviews: [sampleReview],
      totalCount: 4,
      locationId: "loc-123",
    });

    expect(email.html).toContain("and 3 more");
  });

  it("includes correct CTA URL", () => {
    const email = buildReviewAlertEmail({
      ownerName: "Owner",
      locationName: "Acme Cafe",
      reviews: [sampleReview],
      totalCount: 1,
      locationId: "loc-123",
    });

    expect(email.html).toContain(
      "https://nnh.ae/dashboard/locations/loc-123/reviews",
    );
  });
});
