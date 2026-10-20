import { describe, expect, it } from "@jest/globals";
import {
  mergeSyncedReply,
  GOOGLE_REPLY_PROPAGATION_GRACE_MS,
} from "@/lib/reviews/merge-synced-reply";

describe("mergeSyncedReply", () => {
  const baseTime = new Date("2026-10-20T12:00:00.000Z");

  describe("when Google has a reply", () => {
    it("uses Google reply and sets isReplied to true when local has no reply", () => {
      const result = mergeSyncedReply({
        googleReply: "Thank you from Google!",
        localReply: null,
        localIsReplied: false,
        localUpdatedAt: null,
        now: baseTime,
      });

      expect(result).toEqual({
        reply: "Thank you from Google!",
        isReplied: true,
      });
    });

    it("overwrites local draft text with Google reply and sets isReplied to true", () => {
      const result = mergeSyncedReply({
        googleReply: "Published Google reply",
        localReply: "Pending AI draft",
        localIsReplied: false,
        localUpdatedAt: null,
        now: baseTime,
      });

      expect(result).toEqual({
        reply: "Published Google reply",
        isReplied: true,
      });
    });

    it("uses Google reply even if local was already marked replied", () => {
      const result = mergeSyncedReply({
        googleReply: "Updated reply from Google",
        localReply: "Old local reply",
        localIsReplied: true,
        localUpdatedAt: new Date(baseTime.getTime() - 20 * 60 * 1000),
        now: baseTime,
      });

      expect(result).toEqual({
        reply: "Updated reply from Google",
        isReplied: true,
      });
    });
  });

  describe("when Google has no reply and local is not replied", () => {
    it("preserves local draft reply and keeps isReplied as false", () => {
      const result = mergeSyncedReply({
        googleReply: null,
        localReply: "AI draft awaiting human approval",
        localIsReplied: false,
        localUpdatedAt: null,
        now: baseTime,
      });

      expect(result).toEqual({
        reply: "AI draft awaiting human approval",
        isReplied: false,
      });
    });

    it("preserves local draft when localIsReplied is undefined", () => {
      const result = mergeSyncedReply({
        googleReply: null,
        localReply: "Draft reply",
        localIsReplied: undefined,
        localUpdatedAt: null,
        now: baseTime,
      });

      expect(result).toEqual({
        reply: "Draft reply",
        isReplied: false,
      });
    });

    it("returns null reply and isReplied false for unreplied reviews with no draft", () => {
      const result = mergeSyncedReply({
        googleReply: null,
        localReply: null,
        localIsReplied: false,
        localUpdatedAt: null,
        now: baseTime,
      });

      expect(result).toEqual({
        reply: null,
        isReplied: false,
      });
    });

    it("handles empty string googleReply as having no reply", () => {
      const result = mergeSyncedReply({
        googleReply: "   ",
        localReply: "Draft reply",
        localIsReplied: false,
        localUpdatedAt: null,
        now: baseTime,
      });

      expect(result).toEqual({
        reply: "Draft reply",
        isReplied: false,
      });
    });
  });

  describe("when Google has no reply and local says replied", () => {
    it("keeps local reply and isReplied: true within the 15-minute propagation grace window", () => {
      const fiveMinutesAgo = new Date(baseTime.getTime() - 5 * 60 * 1000);
      const result = mergeSyncedReply({
        googleReply: null,
        localReply: "Just posted via our platform",
        localIsReplied: true,
        localUpdatedAt: fiveMinutesAgo,
        now: baseTime,
      });

      expect(result).toEqual({
        reply: "Just posted via our platform",
        isReplied: true,
      });
    });

    it("keeps local reply exactly at the 15-minute boundary", () => {
      const fifteenMinutesAgo = new Date(
        baseTime.getTime() - GOOGLE_REPLY_PROPAGATION_GRACE_MS,
      );
      const result = mergeSyncedReply({
        googleReply: null,
        localReply: "Posted 15 mins ago",
        localIsReplied: true,
        localUpdatedAt: fifteenMinutesAgo,
        now: baseTime,
      });

      expect(result).toEqual({
        reply: "Posted 15 mins ago",
        isReplied: true,
      });
    });

    it("treats reply as deleted on Google if outside the 15-minute grace window", () => {
      const sixteenMinutesAgo = new Date(baseTime.getTime() - 16 * 60 * 1000);
      const result = mergeSyncedReply({
        googleReply: null,
        localReply: "Old reply that was deleted on Google",
        localIsReplied: true,
        localUpdatedAt: sixteenMinutesAgo,
        now: baseTime,
      });

      expect(result).toEqual({
        reply: null,
        isReplied: false,
      });
    });

    it("treats null localUpdatedAt as outside grace window (no updatedAt column)", () => {
      const result = mergeSyncedReply({
        googleReply: null,
        localReply: "Local reply without updatedAt",
        localIsReplied: true,
        localUpdatedAt: null,
        now: baseTime,
      });

      expect(result).toEqual({
        reply: null,
        isReplied: false,
      });
    });

    it("treats undefined localUpdatedAt as outside grace window", () => {
      const result = mergeSyncedReply({
        googleReply: null,
        localReply: "Local reply without updatedAt",
        localIsReplied: true,
        localUpdatedAt: undefined,
        now: baseTime,
      });

      expect(result).toEqual({
        reply: null,
        isReplied: false,
      });
    });

    it("treats invalid date string as outside grace window", () => {
      const result = mergeSyncedReply({
        googleReply: null,
        localReply: "Local reply with invalid date",
        localIsReplied: true,
        localUpdatedAt: "not-a-date",
        now: baseTime,
      });

      expect(result).toEqual({
        reply: null,
        isReplied: false,
      });
    });

    it("works with string ISO timestamp for localUpdatedAt within grace window", () => {
      const fiveMinutesAgo = new Date(
        baseTime.getTime() - 5 * 60 * 1000,
      ).toISOString();
      const result = mergeSyncedReply({
        googleReply: null,
        localReply: "Posted via ISO timestamp",
        localIsReplied: true,
        localUpdatedAt: fiveMinutesAgo,
        now: baseTime,
      });

      expect(result).toEqual({
        reply: "Posted via ISO timestamp",
        isReplied: true,
      });
    });

    it("uses default current time when now is omitted", () => {
      const recentDate = new Date(Date.now() - 60 * 1000); // 1 minute ago
      const result = mergeSyncedReply({
        googleReply: null,
        localReply: "Recent reply",
        localIsReplied: true,
        localUpdatedAt: recentDate,
      });

      expect(result).toEqual({
        reply: "Recent reply",
        isReplied: true,
      });
    });
  });
});
