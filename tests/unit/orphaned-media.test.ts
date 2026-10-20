import { describe, expect, it } from "@jest/globals";
import { findOrphanedMediaIds } from "@/lib/media/orphaned-media";

describe("findOrphanedMediaIds", () => {
  const NOW = new Date("2026-10-21T12:00:00.000Z");
  const THREE_HOURS_AGO = new Date("2026-10-21T09:00:00.000Z");
  const EXACTLY_TWO_HOURS_AGO = new Date("2026-10-21T10:00:00.000Z");
  const ONE_HOUR_AGO = new Date("2026-10-21T11:00:00.000Z");
  const FIVE_MINUTES_AGO = new Date("2026-10-21T11:55:00.000Z");
  const FUTURE = new Date("2026-10-21T13:00:00.000Z");

  describe("completeness check", () => {
    it("returns empty array when complete is false", () => {
      const local = [
        { googleMediaId: "media-1", createdAt: THREE_HOURS_AGO },
        { googleMediaId: "media-2", createdAt: THREE_HOURS_AGO },
      ];
      const result = findOrphanedMediaIds({
        local,
        googleIds: [],
        complete: false,
        now: NOW,
      });
      expect(result).toEqual([]);
    });

    it("returns empty array when complete is false even if Google returned some IDs", () => {
      const local = [
        { googleMediaId: "media-1", createdAt: THREE_HOURS_AGO },
        { googleMediaId: "media-2", createdAt: THREE_HOURS_AGO },
      ];
      const result = findOrphanedMediaIds({
        local,
        googleIds: ["media-1"],
        complete: false,
        now: NOW,
      });
      expect(result).toEqual([]);
    });
  });

  describe("API glitch guard (zero Google IDs)", () => {
    it("returns empty array when Google returns 0 IDs and local has more than 3 rows", () => {
      const local = [
        { googleMediaId: "media-1", createdAt: THREE_HOURS_AGO },
        { googleMediaId: "media-2", createdAt: THREE_HOURS_AGO },
        { googleMediaId: "media-3", createdAt: THREE_HOURS_AGO },
        { googleMediaId: "media-4", createdAt: THREE_HOURS_AGO },
      ];
      const result = findOrphanedMediaIds({
        local,
        googleIds: [],
        complete: true,
        now: NOW,
      });
      expect(result).toEqual([]);
    });

    it("returns orphaned IDs when Google returns 0 IDs and local has exactly 3 rows", () => {
      const local = [
        { googleMediaId: "media-1", createdAt: THREE_HOURS_AGO },
        { googleMediaId: "media-2", createdAt: THREE_HOURS_AGO },
        { googleMediaId: "media-3", createdAt: THREE_HOURS_AGO },
      ];
      const result = findOrphanedMediaIds({
        local,
        googleIds: [],
        complete: true,
        now: NOW,
      });
      expect(result).toEqual(["media-1", "media-2", "media-3"]);
    });

    it("returns orphaned IDs when Google returns 0 IDs and local has 1 row older than 2 hours", () => {
      const local = [{ googleMediaId: "media-1", createdAt: THREE_HOURS_AGO }];
      const result = findOrphanedMediaIds({
        local,
        googleIds: [],
        complete: true,
        now: NOW,
      });
      expect(result).toEqual(["media-1"]);
    });

    it("returns empty array when Google returns 0 IDs and local is empty", () => {
      const result = findOrphanedMediaIds({
        local: [],
        googleIds: [],
        complete: true,
        now: NOW,
      });
      expect(result).toEqual([]);
    });
  });

  describe("2-hour eventual consistency grace period", () => {
    it("skips rows created in the last 2 hours", () => {
      const local = [
        { googleMediaId: "recent-1", createdAt: FIVE_MINUTES_AGO },
        { googleMediaId: "recent-2", createdAt: ONE_HOUR_AGO },
      ];
      const result = findOrphanedMediaIds({
        local,
        googleIds: [],
        complete: true,
        now: NOW,
      });
      expect(result).toEqual([]);
    });

    it("includes rows created exactly 2 hours ago or older", () => {
      const local = [
        { googleMediaId: "two-hours-ago", createdAt: EXACTLY_TWO_HOURS_AGO },
        { googleMediaId: "three-hours-ago", createdAt: THREE_HOURS_AGO },
      ];
      const result = findOrphanedMediaIds({
        local,
        googleIds: [],
        complete: true,
        now: NOW,
      });
      expect(result).toEqual(["two-hours-ago", "three-hours-ago"]);
    });

    it("skips rows with future createdAt timestamps", () => {
      const local = [{ googleMediaId: "future-media", createdAt: FUTURE }];
      const result = findOrphanedMediaIds({
        local,
        googleIds: [],
        complete: true,
        now: NOW,
      });
      expect(result).toEqual([]);
    });
  });

  describe("orphan detection with Google IDs present", () => {
    it("returns only IDs missing from googleIds that are older than 2 hours", () => {
      const local = [
        { googleMediaId: "exists-in-google", createdAt: THREE_HOURS_AGO },
        { googleMediaId: "deleted-from-google", createdAt: THREE_HOURS_AGO },
        { googleMediaId: "recently-added", createdAt: FIVE_MINUTES_AGO },
      ];
      const result = findOrphanedMediaIds({
        local,
        googleIds: ["exists-in-google"],
        complete: true,
        now: NOW,
      });
      expect(result).toEqual(["deleted-from-google"]);
    });

    it("returns empty array when all local items still exist in Google", () => {
      const local = [
        { googleMediaId: "photo-1", createdAt: THREE_HOURS_AGO },
        { googleMediaId: "photo-2", createdAt: ONE_HOUR_AGO },
      ];
      const result = findOrphanedMediaIds({
        local,
        googleIds: ["photo-1", "photo-2", "photo-3"],
        complete: true,
        now: NOW,
      });
      expect(result).toEqual([]);
    });

    it("does not trigger the glitch guard when Google returns at least one ID even if local > 3", () => {
      const local = [
        { googleMediaId: "photo-1", createdAt: THREE_HOURS_AGO },
        { googleMediaId: "photo-2", createdAt: THREE_HOURS_AGO },
        { googleMediaId: "photo-3", createdAt: THREE_HOURS_AGO },
        { googleMediaId: "photo-4", createdAt: THREE_HOURS_AGO },
      ];
      const result = findOrphanedMediaIds({
        local,
        googleIds: ["photo-1"],
        complete: true,
        now: NOW,
      });
      expect(result).toEqual(["photo-2", "photo-3", "photo-4"]);
    });
  });
});
