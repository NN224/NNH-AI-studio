import { describe, expect, test } from "@jest/globals";
import type { AuditSignal } from "@/lib/audit/signals";
import { rankPriorities } from "@/lib/audit/priorities";

function makeSignal(
  id: string,
  severity: AuditSignal["severity"],
): AuditSignal {
  return {
    id,
    severity,
    daysSince: null,
    value: null,
    ratio: null,
  };
}

describe("rankPriorities", () => {
  const locationId = "loc-123";

  test("filters out ok and unknown signals", () => {
    const signals: AuditSignal[] = [
      makeSignal("negative-unreplied", "ok"),
      makeSignal("last-post", "unknown"),
      makeSignal("new-reviews-30d", "critical"),
      makeSignal("hours-set", "warning"),
    ];

    const result = rankPriorities(signals, locationId);
    expect(result.map((r) => r.signalId)).toEqual([
      "new-reviews-30d",
      "hours-set",
    ]);
  });

  test("returns empty array when no critical or warning signals exist", () => {
    const signals: AuditSignal[] = [
      makeSignal("negative-unreplied", "ok"),
      makeSignal("last-post", "unknown"),
    ];
    expect(rankPriorities(signals, locationId)).toEqual([]);
  });

  test("sorts critical before warning regardless of business impact order", () => {
    // hours-set is low impact (critical), negative-unreplied is top impact (warning)
    const signals: AuditSignal[] = [
      makeSignal("negative-unreplied", "warning"),
      makeSignal("hours-set", "critical"),
    ];

    const result = rankPriorities(signals, locationId);
    expect(result[0]?.signalId).toBe("hours-set");
    expect(result[0]?.severity).toBe("critical");
    expect(result[1]?.signalId).toBe("negative-unreplied");
    expect(result[1]?.severity).toBe("warning");
  });

  test("sorts within the same severity by business impact order", () => {
    const signals: AuditSignal[] = [
      makeSignal("hours-set", "critical"),
      makeSignal("unreplied-reviews", "critical"),
      makeSignal("negative-unreplied", "critical"),
      makeSignal("last-sync", "critical"),
      makeSignal("views-trend", "critical"),
      makeSignal("new-reviews-30d", "critical"),
      makeSignal("average-rating", "critical"),
      makeSignal("last-post", "critical"),
      makeSignal("photo-count", "critical"),
    ];

    const result = rankPriorities(signals, locationId);
    expect(result.map((r) => r.signalId)).toEqual([
      "negative-unreplied",
      "new-reviews-30d",
      "last-sync",
      "views-trend",
      "unreplied-reviews",
      // average-rating leads to the same fix as unreplied-reviews, so it is folded in
      "last-post",
      "photo-count",
      "hours-set",
    ]);
  });

  test("keeps one item per fix, the most urgent one", () => {
    const result = rankPriorities(
      [
        makeSignal("review-count", "warning"),
        makeSignal("new-reviews-30d", "critical"),
      ],
      locationId,
    );
    expect(result.map((r) => r.signalId)).toEqual(["new-reviews-30d"]);
  });

  test("places unlisted signals ('everything else') after hours-set", () => {
    const signals: AuditSignal[] = [
      makeSignal("review-count", "critical"),
      makeSignal("hours-set", "critical"),
      makeSignal("negative-reviews", "critical"),
      makeSignal("last-photo", "critical"),
    ];

    const result = rankPriorities(signals, locationId);
    // last-photo is rank 8, hours-set is rank 10, review-count & negative-reviews are fallback (>10)
    expect(result[0]?.signalId).toBe("last-photo");
    expect(result[1]?.signalId).toBe("hours-set");
    expect(result.slice(2).map((r) => r.signalId)).toEqual(
      expect.arrayContaining(["review-count", "negative-reviews"]),
    );
  });

  test("correctly maps actions and hrefs for all known signal IDs", () => {
    const base = `/dashboard/locations/${locationId}`;

    const testCases: Array<{
      id: string;
      expectedAction: string;
      expectedHref: string;
    }> = [
      {
        id: "negative-unreplied",
        expectedAction: "reply_negative",
        expectedHref: `${base}/reviews`,
      },
      {
        id: "new-reviews-30d",
        expectedAction: "review_link",
        expectedHref: `${base}/reviews`,
      },
      {
        id: "review-count",
        expectedAction: "review_link",
        expectedHref: `${base}/reviews`,
      },
      {
        id: "last-sync",
        expectedAction: "reconnect",
        expectedHref: "/dashboard/settings?tab=connected",
      },
      {
        id: "views-trend",
        expectedAction: "performance",
        expectedHref: `${base}/insights?tab=performance`,
      },
      {
        id: "unreplied-reviews",
        expectedAction: "reviews",
        expectedHref: `${base}/reviews`,
      },
      {
        id: "average-rating",
        expectedAction: "reviews",
        expectedHref: `${base}/reviews`,
      },
      {
        id: "negative-reviews",
        expectedAction: "reviews",
        expectedHref: `${base}/reviews`,
      },
      {
        id: "last-post",
        expectedAction: "post",
        expectedHref: `${base}/posts`,
      },
      {
        id: "photo-count",
        expectedAction: "photos",
        expectedHref: `${base}/profile#photos`,
      },
      {
        id: "last-photo",
        expectedAction: "photos",
        expectedHref: `${base}/profile#photos`,
      },
      {
        id: "hours-set",
        expectedAction: "profile",
        expectedHref: `${base}/profile#hours`,
      },
      {
        id: "unknown-custom-signal",
        expectedAction: "profile",
        expectedHref: `${base}/profile`,
      },
    ];

    for (const tc of testCases) {
      const result = rankPriorities(
        [makeSignal(tc.id, "critical")],
        locationId,
      );
      expect(result).toHaveLength(1);
      expect(result[0]?.action).toBe(tc.expectedAction);
      expect(result[0]?.href).toBe(tc.expectedHref);
      expect(result[0]?.signalId).toBe(tc.id);
      expect(result[0]?.severity).toBe("critical");
      expect(result[0]?.signal).toBeDefined();
    }
  });
});
