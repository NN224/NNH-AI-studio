import { describe, expect, test } from "@jest/globals";
import {
  ACTIVITY_THRESHOLDS,
  REVIEW_THRESHOLDS,
  VISIBILITY_THRESHOLDS,
  buildActivitySignals,
  buildReviewSignals,
  buildVisibilitySignals,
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

  test("grades photo-count across all threshold boundaries", () => {
    // ok at >= 10
    const okSignal = buildActivitySignals({
      lastPostAt: new Date(),
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
      photoCount: 10,
    }).find((s) => s.id === "photo-count");
    expect(okSignal?.severity).toBe("ok");
    expect(okSignal?.value).toBe(10);

    const highOkSignal = buildActivitySignals({
      lastPostAt: new Date(),
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
      photoCount: 25,
    }).find((s) => s.id === "photo-count");
    expect(highOkSignal?.severity).toBe("ok");

    // warning at 3-9
    const warningUpper = buildActivitySignals({
      lastPostAt: new Date(),
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
      photoCount: 9,
    }).find((s) => s.id === "photo-count");
    expect(warningUpper?.severity).toBe("warning");

    const warningLower = buildActivitySignals({
      lastPostAt: new Date(),
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
      photoCount: 3,
    }).find((s) => s.id === "photo-count");
    expect(warningLower?.severity).toBe("warning");

    // critical at < 3
    const criticalUpper = buildActivitySignals({
      lastPostAt: new Date(),
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
      photoCount: 2,
    }).find((s) => s.id === "photo-count");
    expect(criticalUpper?.severity).toBe("critical");

    const criticalZero = buildActivitySignals({
      lastPostAt: new Date(),
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
      photoCount: 0,
    }).find((s) => s.id === "photo-count");
    expect(criticalZero?.severity).toBe("critical");

    // unknown when null
    const unknownSignal = buildActivitySignals({
      lastPostAt: new Date(),
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
      photoCount: null,
    }).find((s) => s.id === "photo-count");
    expect(unknownSignal?.severity).toBe("unknown");
    expect(unknownSignal?.value).toBeNull();
  });

  test("grades hours-set as critical when periods are missing or empty", () => {
    // null regular_hours
    const nullHours = buildActivitySignals({
      lastPostAt: new Date(),
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
      regularHours: null,
    }).find((s) => s.id === "hours-set");
    expect(nullHours?.severity).toBe("critical");
    expect(nullHours?.value).toBe(0);

    // empty periods array
    const emptyPeriods = buildActivitySignals({
      lastPostAt: new Date(),
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
      regularHours: { periods: [] },
    }).find((s) => s.id === "hours-set");
    expect(emptyPeriods?.severity).toBe("critical");
    expect(emptyPeriods?.value).toBe(0);

    // periods is null
    const periodsNull = buildActivitySignals({
      lastPostAt: new Date(),
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
      regularHours: { periods: null },
    }).find((s) => s.id === "hours-set");
    expect(periodsNull?.severity).toBe("critical");

    // ok when periods are configured
    const withPeriods = buildActivitySignals({
      lastPostAt: new Date(),
      lastPhotoAt: new Date(),
      lastSyncAt: new Date(),
      regularHours: {
        periods: [
          { openDay: "MONDAY", closeDay: "MONDAY" },
          { openDay: "TUESDAY", closeDay: "TUESDAY" },
        ],
      },
    }).find((s) => s.id === "hours-set");
    expect(withPeriods?.severity).toBe("ok");
    expect(withPeriods?.value).toBe(2);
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

  test("grades new-reviews-30d across all threshold boundaries", () => {
    const daysAgo = (days: number): Date =>
      new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // ok when >= 2 in 30 days
    const okBoundary = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 0,
      averageRating: 4.5,
      negativeCount: 0,
      newReviews30d: 2,
      newestReviewAt: daysAgo(5),
    }).find((s) => s.id === "new-reviews-30d");
    expect(okBoundary?.severity).toBe("ok");
    expect(okBoundary?.value).toBe(2);
    expect(okBoundary?.daysSince).toBe(5);

    const okWellAbove = buildReviewSignals({
      totalReviews: 100,
      unrepliedCount: 0,
      averageRating: 4.8,
      negativeCount: 0,
      newReviews30d: 8,
      newestReviewAt: daysAgo(1),
    }).find((s) => s.id === "new-reviews-30d");
    expect(okWellAbove?.severity).toBe("ok");

    // warning when 1 in 30 days
    const warningSingle = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 0,
      averageRating: 4.5,
      negativeCount: 0,
      newReviews30d: 1,
      newestReviewAt: daysAgo(15),
    }).find((s) => s.id === "new-reviews-30d");
    expect(warningSingle?.severity).toBe("warning");

    // warning when 0 in 30 days, but newest review is within 90 days
    const warningWithin90 = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 0,
      averageRating: 4.5,
      negativeCount: 0,
      newReviews30d: 0,
      newestReviewAt: daysAgo(45),
    }).find((s) => s.id === "new-reviews-30d");
    expect(warningWithin90?.severity).toBe("warning");

    // boundary: 89 days ago is still within 90 days -> warning
    const warningAt89Days = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 0,
      averageRating: 4.5,
      negativeCount: 0,
      newReviews30d: 0,
      newestReviewAt: daysAgo(89),
    }).find((s) => s.id === "new-reviews-30d");
    expect(warningAt89Days?.severity).toBe("warning");

    // critical when 0 in last 90 days (boundary: exactly 90 days, totalReviews >= 25)
    const criticalAt90Days = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 0,
      averageRating: 4.5,
      negativeCount: 0,
      newReviews30d: 0,
      newestReviewAt: daysAgo(90),
    }).find((s) => s.id === "new-reviews-30d");
    expect(criticalAt90Days?.severity).toBe("critical");

    const criticalAt120Days = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 0,
      averageRating: 4.5,
      negativeCount: 0,
      newReviews30d: 0,
      newestReviewAt: daysAgo(120),
    }).find((s) => s.id === "new-reviews-30d");
    expect(criticalAt120Days?.severity).toBe("critical");

    // if total reviews < 25, grade at most warning (even if 0 in 90 days)
    const cappedWarning = buildReviewSignals({
      totalReviews: 24,
      unrepliedCount: 0,
      averageRating: 4.5,
      negativeCount: 0,
      newReviews30d: 0,
      newestReviewAt: daysAgo(150),
    }).find((s) => s.id === "new-reviews-30d");
    expect(cappedWarning?.severity).toBe("warning");

    const cappedZeroReviews = buildReviewSignals({
      totalReviews: 0,
      unrepliedCount: 0,
      averageRating: null,
      negativeCount: 0,
      newReviews30d: 0,
      newestReviewAt: null,
    }).find((s) => s.id === "new-reviews-30d");
    expect(cappedZeroReviews?.severity).toBe("warning");
    expect(cappedZeroReviews?.newestDate).toBeNull();
  });

  test("new-reviews-30d formats date for detail display", () => {
    const fixedDate = new Date("2026-10-14T12:00:00.000Z");
    const signal = buildReviewSignals({
      totalReviews: 40,
      unrepliedCount: 0,
      averageRating: 4.5,
      negativeCount: 0,
      newReviews30d: 4,
      newestReviewAt: fixedDate,
    }).find((s) => s.id === "new-reviews-30d");

    expect(signal?.value).toBe(4);
    expect(signal?.newestDate).toBe("2026-10-14");
  });

  test("grades negative-unreplied across all threshold boundaries", () => {
    const daysAgo = (days: number): Date =>
      new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // ok when 0
    const okZero = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 0,
      averageRating: 4.5,
      negativeCount: 0,
      negativeUnrepliedCount: 0,
      oldestNegativeUnrepliedAt: null,
    }).find((s) => s.id === "negative-unreplied");

    expect(okZero?.severity).toBe("ok");
    expect(okZero?.value).toBe(0);
    expect(okZero?.daysSince).toBeNull();
    expect(okZero?.ratio).toBeNull();

    // ok when omitted (defaults to 0)
    const okOmitted = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 0,
      averageRating: 4.5,
      negativeCount: 0,
    }).find((s) => s.id === "negative-unreplied");

    expect(okOmitted?.severity).toBe("ok");
    expect(okOmitted?.value).toBe(0);
    expect(okOmitted?.daysSince).toBeNull();

    // warning when >= 1 and oldest is under 2 days old (0 days)
    const warningToday = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 1,
      averageRating: 4.5,
      negativeCount: 1,
      negativeUnrepliedCount: 1,
      oldestNegativeUnrepliedAt: daysAgo(0),
    }).find((s) => s.id === "negative-unreplied");

    expect(warningToday?.severity).toBe("warning");
    expect(warningToday?.value).toBe(1);
    expect(warningToday?.daysSince).toBe(0);

    // warning when >= 1 and oldest is 1 day old
    const warningOneDay = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 2,
      averageRating: 4.5,
      negativeCount: 2,
      negativeUnrepliedCount: 2,
      oldestNegativeUnrepliedAt: daysAgo(1),
    }).find((s) => s.id === "negative-unreplied");

    expect(warningOneDay?.severity).toBe("warning");
    expect(warningOneDay?.value).toBe(2);
    expect(warningOneDay?.daysSince).toBe(1);

    // critical when oldest is 2+ days old (boundary: exactly 2 days)
    const criticalTwoDays = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 1,
      averageRating: 4.5,
      negativeCount: 1,
      negativeUnrepliedCount: 1,
      oldestNegativeUnrepliedAt: daysAgo(2),
    }).find((s) => s.id === "negative-unreplied");

    expect(criticalTwoDays?.severity).toBe("critical");
    expect(criticalTwoDays?.value).toBe(1);
    expect(criticalTwoDays?.daysSince).toBe(2);

    // critical when oldest is well past 2 days (e.g. 45 days)
    const criticalOlder = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 3,
      averageRating: 4.5,
      negativeCount: 3,
      negativeUnrepliedCount: 3,
      oldestNegativeUnrepliedAt: daysAgo(45),
    }).find((s) => s.id === "negative-unreplied");

    expect(criticalOlder?.severity).toBe("critical");
    expect(criticalOlder?.value).toBe(3);
    expect(criticalOlder?.daysSince).toBe(45);

    // critical when count >= 1 but oldest date is absent
    const criticalNoDate = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 1,
      averageRating: 4.5,
      negativeCount: 1,
      negativeUnrepliedCount: 1,
      oldestNegativeUnrepliedAt: null,
    }).find((s) => s.id === "negative-unreplied");

    expect(criticalNoDate?.severity).toBe("critical");
    expect(criticalNoDate?.daysSince).toBeNull();

    // unknown when count >= 1 but date is unparseable
    const unknownDate = buildReviewSignals({
      totalReviews: 50,
      unrepliedCount: 1,
      averageRating: 4.5,
      negativeCount: 1,
      negativeUnrepliedCount: 1,
      oldestNegativeUnrepliedAt: "not-a-valid-date",
    }).find((s) => s.id === "negative-unreplied");

    expect(unknownDate?.severity).toBe("unknown");
    expect(unknownDate?.daysSince).toBeNull();
  });
});

describe("visibility signals", () => {
  test("grades views-trend across all threshold boundaries", () => {
    // ok when change > -20%
    const okPositive = buildVisibilitySignals({
      currentViews: 150,
      previousViews: 120,
      change: 25,
    })[0];
    expect(okPositive?.severity).toBe("ok");
    expect(okPositive?.value).toBe(150);
    expect(okPositive?.previousValue).toBe(120);
    expect(okPositive?.change).toBe(25);

    const okZero = buildVisibilitySignals({
      currentViews: 100,
      previousViews: 100,
      change: 0,
    })[0];
    expect(okZero?.severity).toBe("ok");

    const okBoundary = buildVisibilitySignals({
      currentViews: 81,
      previousViews: 100,
      change: -19,
    })[0];
    expect(okBoundary?.severity).toBe("ok");

    // warning when <= -20% and > -40%
    const warningBoundary = buildVisibilitySignals({
      currentViews: 80,
      previousViews: 100,
      change: -20,
    })[0];
    expect(warningBoundary?.severity).toBe("warning");

    const warningLowerBoundary = buildVisibilitySignals({
      currentViews: 61,
      previousViews: 100,
      change: -39,
    })[0];
    expect(warningLowerBoundary?.severity).toBe("warning");

    // critical when <= -40%
    const criticalBoundary = buildVisibilitySignals({
      currentViews: 60,
      previousViews: 100,
      change: -40,
    })[0];
    expect(criticalBoundary?.severity).toBe("critical");

    const criticalSevere = buildVisibilitySignals({
      currentViews: 30,
      previousViews: 100,
      change: -70,
    })[0];
    expect(criticalSevere?.severity).toBe("critical");

    // unknown when change is null (no cache data or no previous week)
    const unknownNoCache = buildVisibilitySignals({
      currentViews: null,
      previousViews: null,
      change: null,
    })[0];
    expect(unknownNoCache?.severity).toBe("unknown");
    expect(unknownNoCache?.value).toBeNull();
    expect(unknownNoCache?.change).toBeNull();

    const unknownNoPrevWeek = buildVisibilitySignals({
      currentViews: 50,
      previousViews: 0,
      change: null,
    })[0];
    expect(unknownNoPrevWeek?.severity).toBe("unknown");
    expect(unknownNoPrevWeek?.value).toBe(50);
    expect(unknownNoPrevWeek?.change).toBeNull();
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
