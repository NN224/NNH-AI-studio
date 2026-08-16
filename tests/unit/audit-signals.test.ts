import { describe, expect, test } from "@jest/globals";
import {
  ACTIVITY_THRESHOLDS,
  buildActivitySignals,
  buildReviewSignals,
  summariseAudit,
} from "@/lib/audit/signals";

/**
 * The audit surface exists to say one thing per location: what is wrong, and
 * how urgent. These cover the judgement calls in that translation — the raw
 * numbers come from queries, but deciding that 190 days without a post is
 * "critical" rather than "a number on a page" is what makes it an audit.
 */

describe("activity signals", () => {
  test("flags a location that has not posted in months", () => {
    // Arrange — G Nightclub's real shape: synced long ago, nothing since
    const lastPost = new Date(Date.now() - 190 * 24 * 60 * 60 * 1000);

    // Act
    const signals = buildActivitySignals({
      lastPostAt: lastPost,
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
    });

    // Assert
    const post = signals.find((s) => s.id === "last-post");
    expect(post?.severity).toBe("critical");
    expect(post?.daysSince).toBe(190);
  });

  test("treats a recent post as healthy", () => {
    // Arrange
    const lastPost = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

    // Act
    const signals = buildActivitySignals({
      lastPostAt: lastPost,
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
    });

    // Assert
    expect(signals.find((s) => s.id === "last-post")?.severity).toBe("ok");
  });

  test("never-posted is critical, not unknown", () => {
    // Arrange + Act
    const signals = buildActivitySignals({
      lastPostAt: null,
      lastPhotoAt: null,
      lastSyncAt: new Date(),
    });

    // Assert — a profile with no posts at all is the worst case, not a gap
    expect(signals.find((s) => s.id === "last-post")?.severity).toBe(
      "critical",
    );
    expect(signals.find((s) => s.id === "last-post")?.daysSince).toBeNull();
  });

  test("accepts a timestamp the driver handed back as a string", () => {
    // Arrange — a raw SQL aggregate like MAX(COALESCE(published_at, created_at))
    // carries no column type, so postgres returns it as text while the
    // `sql<Date>` annotation claims otherwise. Calling getTime() on that threw
    // and took the whole audit page down with a 500. Formatted the way the
    // driver actually returned it: "2026-07-18 14:32:51.516", no timezone.
    const days = 40;
    const asText = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
      .toISOString()
      .replace("T", " ")
      .replace("Z", "");

    // Act
    const signals = buildActivitySignals({
      lastPostAt: asText,
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
    });

    // Assert — read as a real date, not rejected and not crashed
    const post = signals.find((s) => s.id === "last-post");
    expect(post?.daysSince).toBe(days);
    expect(post?.severity).toBe("critical");
  });

  test("treats an unparseable timestamp as unknown rather than throwing", () => {
    // Arrange + Act
    const signals = buildActivitySignals({
      lastPostAt: "not a date at all",
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
    });

    // Assert — a malformed value must not decide the verdict either way
    const post = signals.find((s) => s.id === "last-post");
    expect(post?.severity).toBe("unknown");
    expect(post?.daysSince).toBeNull();
  });

  test("a stale sync is surfaced, because every other signal depends on it", () => {
    // Arrange — 6 months without a sync means the whole audit is reading old data
    const lastSync = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);

    // Act
    const signals = buildActivitySignals({
      lastPostAt: new Date(),
      lastPhotoAt: new Date(),
      lastSyncAt: lastSync,
    });

    // Assert
    expect(signals.find((s) => s.id === "last-sync")?.severity).toBe(
      "critical",
    );
  });

  test("crosses from warning to critical exactly at the documented threshold", () => {
    // Arrange
    const atWarning = new Date(
      Date.now() - ACTIVITY_THRESHOLDS.POST_WARNING_DAYS * 24 * 60 * 60 * 1000,
    );
    const atCritical = new Date(
      Date.now() - ACTIVITY_THRESHOLDS.POST_CRITICAL_DAYS * 24 * 60 * 60 * 1000,
    );

    // Act
    const warning = buildActivitySignals({
      lastPostAt: atWarning,
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
    });
    const critical = buildActivitySignals({
      lastPostAt: atCritical,
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
    });

    // Assert
    expect(warning.find((s) => s.id === "last-post")?.severity).toBe("warning");
    expect(critical.find((s) => s.id === "last-post")?.severity).toBe(
      "critical",
    );
  });
});

describe("review signals", () => {
  test("flags unreplied reviews, which no existing score penalises", () => {
    // Arrange
    const signals = buildReviewSignals({
      totalReviews: 100,
      unrepliedCount: 40,
      averageRating: 4.5,
      negativeCount: 5,
    });

    // Act
    const unreplied = signals.find((s) => s.id === "unreplied-reviews");

    // Assert
    expect(unreplied?.severity).toBe("critical");
    expect(unreplied?.value).toBe(40);
  });

  test("a fully answered profile is healthy", () => {
    // Arrange + Act
    const signals = buildReviewSignals({
      totalReviews: 100,
      unrepliedCount: 0,
      averageRating: 4.8,
      negativeCount: 2,
    });

    // Assert
    expect(signals.every((s) => s.severity === "ok")).toBe(true);
  });

  test("a low rating is flagged even when everything is answered", () => {
    // Arrange + Act
    const signals = buildReviewSignals({
      totalReviews: 159,
      unrepliedCount: 0,
      averageRating: 3.4, // G Nightclub's actual rating
      negativeCount: 30,
    });

    // Assert
    expect(signals.find((s) => s.id === "average-rating")?.severity).toBe(
      "critical",
    );
  });

  test("rounds the rating to what a person would read", () => {
    // Arrange — Cavalli's actual stored average, straight from avg()
    const signals = buildReviewSignals({
      totalReviews: 1181,
      unrepliedCount: 0,
      averageRating: 4.295512277730737,
      negativeCount: 124,
    });

    // Act
    const rating = signals.find((s) => s.id === "average-rating");

    // Assert — the raw float would render all seventeen digits on screen
    expect(rating?.value).toBe(4.3);
  });

  test("grades the rating it displays, not a more precise hidden one", () => {
    // Arrange — 4.2955 rounds to 4.3, which is exactly the warning threshold.
    // Showing "4.3" while grading it a warning would read as a contradiction.
    const signals = buildReviewSignals({
      totalReviews: 1181,
      unrepliedCount: 0,
      averageRating: 4.295512277730737,
      negativeCount: 124,
    });

    // Act + Assert
    expect(signals.find((s) => s.id === "average-rating")?.severity).toBe("ok");
  });

  test("exposes the share behind a ratio-graded finding", () => {
    // Arrange — the salon: 34 of 42 unanswered
    const signals = buildReviewSignals({
      totalReviews: 42,
      unrepliedCount: 34,
      averageRating: 4.6,
      negativeCount: 4,
    });

    // Act
    const unreplied = signals.find((s) => s.id === "unreplied-reviews");

    // Assert — the count is what you act on, the share is what was graded
    expect(unreplied?.value).toBe(34);
    expect(unreplied?.ratio).toBe(0.81);
  });

  test("leaves the share unknown when there is nothing to take a share of", () => {
    // Arrange + Act
    const signals = buildReviewSignals({
      totalReviews: 0,
      unrepliedCount: 0,
      averageRating: null,
      negativeCount: 0,
    });

    // Assert
    expect(signals.find((s) => s.id === "unreplied-reviews")?.ratio).toBeNull();
  });

  test("no reviews at all reads as a gap, not a perfect score", () => {
    // Arrange + Act — Disco Dubai: 0 reviews
    const signals = buildReviewSignals({
      totalReviews: 0,
      unrepliedCount: 0,
      averageRating: null,
      negativeCount: 0,
    });

    // Assert
    expect(signals.find((s) => s.id === "review-count")?.severity).toBe(
      "critical",
    );
    // Rating cannot be judged with no reviews — it must not read as failing
    expect(signals.find((s) => s.id === "average-rating")?.severity).toBe(
      "unknown",
    );
  });
});

describe("audit summary", () => {
  test("counts findings by severity and derives an overall verdict", () => {
    // Arrange
    const signals = [
      { severity: "critical" as const },
      { severity: "warning" as const },
      { severity: "ok" as const },
      { severity: "unknown" as const },
    ];

    // Act
    const summary = summariseAudit(signals);

    // Assert
    expect(summary.critical).toBe(1);
    expect(summary.warning).toBe(1);
    expect(summary.ok).toBe(1);
    expect(summary.verdict).toBe("needs_attention");
  });

  test("one critical finding outweighs many healthy ones", () => {
    // Arrange
    const signals = [
      ...Array.from({ length: 20 }, () => ({ severity: "ok" as const })),
      { severity: "critical" as const },
    ];

    // Act + Assert — an audit that averages away a critical finding is useless
    expect(summariseAudit(signals).verdict).toBe("needs_attention");
  });

  test("warnings alone do not read as needing attention", () => {
    // Arrange + Act
    const summary = summariseAudit([
      { severity: "warning" },
      { severity: "ok" },
    ]);

    // Assert
    expect(summary.verdict).toBe("could_improve");
  });

  test("all clear reads as healthy", () => {
    // Arrange + Act
    const summary = summariseAudit([{ severity: "ok" }, { severity: "ok" }]);

    // Assert
    expect(summary.verdict).toBe("healthy");
  });

  test("a single ok among unknowns is not healthy", () => {
    // Arrange — the common shape while a leg of the report fails to load.
    // Reporting "healthy" off one measured signal would be a false all-clear.
    const summary = summariseAudit([
      { severity: "ok" },
      { severity: "unknown" },
      { severity: "unknown" },
    ]);

    // Assert
    expect(summary.verdict).toBe("insufficient_data");
  });

  test("unknown findings never inflate the verdict", () => {
    // Arrange + Act — a profile we cannot judge is not a healthy profile
    const summary = summariseAudit([
      { severity: "unknown" },
      { severity: "unknown" },
    ]);

    // Assert
    expect(summary.verdict).toBe("insufficient_data");
  });
});
