import { describe, expect, it } from "@jest/globals";
import {
  FULL_SYNC_INTERVAL_MS,
  LAST_FULL_SYNC_KEY,
  hasReviewChanged,
  isFullSyncDue,
  readLastFullSync,
} from "@/lib/inngest/utils/review-sync-mode";

/**
 * The hourly review sync stops paging at the first page with no changes and
 * only does a full pass once every 20 hours. These helpers decide both; a
 * wrong answer either re-reads every review each hour (the egress outage of
 * 2026-10) or silently skips edits Google made to old reviews.
 */

const HOUR = 60 * 60 * 1000;

const stored = {
  reply: "Thanks!",
  isReplied: true,
  comment: "Great night",
  starRating: 5,
};

const incoming = {
  reply: "Thanks!",
  isReplied: true,
  comment: "Great night",
  starRating: 5,
};

describe("hasReviewChanged", () => {
  it("treats an identical review as unchanged", () => {
    expect(hasReviewChanged(stored, incoming)).toBe(false);
  });

  it("treats a null stored reply and a null incoming reply as equal", () => {
    expect(
      hasReviewChanged(
        { ...stored, reply: null, isReplied: null },
        { ...incoming, reply: null, isReplied: false },
      ),
    ).toBe(false);
  });

  it("detects a new owner reply", () => {
    expect(
      hasReviewChanged(
        { ...stored, reply: null, isReplied: false },
        { ...incoming, reply: "Thanks!", isReplied: true },
      ),
    ).toBe(true);
  });

  it("detects an edited comment", () => {
    expect(
      hasReviewChanged(stored, { ...incoming, comment: "Great night, loud" }),
    ).toBe(true);
  });

  it("detects a changed star rating", () => {
    expect(hasReviewChanged(stored, { ...incoming, starRating: 3 })).toBe(true);
  });
});

describe("readLastFullSync", () => {
  it("returns null when metadata is missing or not an object", () => {
    expect(readLastFullSync(null)).toBeNull();
    expect(readLastFullSync(undefined)).toBeNull();
    expect(readLastFullSync("2026-10-14")).toBeNull();
    expect(readLastFullSync([])).toBeNull();
  });

  it("returns null when the key is absent, empty or not a date", () => {
    expect(readLastFullSync({})).toBeNull();
    expect(readLastFullSync({ [LAST_FULL_SYNC_KEY]: "" })).toBeNull();
    expect(readLastFullSync({ [LAST_FULL_SYNC_KEY]: "soon" })).toBeNull();
  });

  it("parses an ISO timestamp", () => {
    const iso = "2026-10-14T03:00:00.000Z";
    expect(readLastFullSync({ [LAST_FULL_SYNC_KEY]: iso })?.toISOString()).toBe(
      iso,
    );
  });
});

describe("isFullSyncDue", () => {
  const now = Date.parse("2026-10-14T12:00:00.000Z");

  it("is due when no full pass was ever recorded", () => {
    expect(isFullSyncDue(false, null, now)).toBe(true);
  });

  it("is due when explicitly requested, even right after a full pass", () => {
    expect(isFullSyncDue(true, new Date(now - HOUR), now)).toBe(true);
  });

  it("is not due 19 hours after the last full pass", () => {
    expect(isFullSyncDue(false, new Date(now - 19 * HOUR), now)).toBe(false);
  });

  it("is due 21 hours after the last full pass", () => {
    expect(isFullSyncDue(false, new Date(now - 21 * HOUR), now)).toBe(true);
  });

  it("uses a 20 hour interval so an hourly cron does one full pass a day", () => {
    expect(FULL_SYNC_INTERVAL_MS).toBe(20 * HOUR);
  });
});
