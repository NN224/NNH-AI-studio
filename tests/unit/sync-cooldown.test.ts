import { describe, expect, it } from "@jest/globals";
import {
  checkSyncCooldown,
  formatCooldownWait,
  FREE_PLAN_COOLDOWN_MINUTES,
  PAID_PLAN_COOLDOWN_MINUTES,
  hasNeverSyncedAccount,
} from "@/lib/sync/cooldown";

describe("checkSyncCooldown", () => {
  const baseTime = new Date("2026-10-21T12:00:00Z");

  describe("when lastSyncAt is missing or invalid", () => {
    it("allows sync when lastSyncAt is null", () => {
      const decision = checkSyncCooldown(null, "free", baseTime);
      expect(decision.allowed).toBe(true);
      expect(decision.remainingMinutes).toBe(0);
    });

    it("allows sync when lastSyncAt is undefined", () => {
      const decision = checkSyncCooldown(undefined, "pro", baseTime);
      expect(decision.allowed).toBe(true);
      expect(decision.remainingMinutes).toBe(0);
    });

    it("allows sync when lastSyncAt is an invalid date string", () => {
      const decision = checkSyncCooldown("invalid-date", "free", baseTime);
      expect(decision.allowed).toBe(true);
      expect(decision.remainingMinutes).toBe(0);
    });
  });

  describe("Free plan cooldown (6 hours / 360 minutes)", () => {
    it("blocks sync when last sync was 1 hour ago", () => {
      const oneHourAgo = new Date(baseTime.getTime() - 60 * 60 * 1000);
      const decision = checkSyncCooldown(oneHourAgo, "free", baseTime);

      expect(decision.allowed).toBe(false);
      expect(decision.cooldownMinutes).toBe(FREE_PLAN_COOLDOWN_MINUTES);
      expect(decision.remainingMinutes).toBe(300);
    });

    it("blocks sync when last sync was 5 hours and 30 minutes ago", () => {
      const syncTime = new Date(baseTime.getTime() - 330 * 60 * 1000);
      const decision = checkSyncCooldown(syncTime, "free", baseTime);

      expect(decision.allowed).toBe(false);
      expect(decision.remainingMinutes).toBe(30);
    });

    it("rounds up remaining minutes when seconds remain", () => {
      const syncTime = new Date(
        baseTime.getTime() - (359 * 60 * 1000 + 30 * 1000),
      );
      const decision = checkSyncCooldown(syncTime, "free", baseTime);

      expect(decision.allowed).toBe(false);
      expect(decision.remainingMinutes).toBe(1);
    });

    it("allows sync when exactly 6 hours have passed", () => {
      const sixHoursAgo = new Date(baseTime.getTime() - 360 * 60 * 1000);
      const decision = checkSyncCooldown(sixHoursAgo, "free", baseTime);

      expect(decision.allowed).toBe(true);
      expect(decision.remainingMinutes).toBe(0);
    });

    it("allows sync when more than 6 hours have passed", () => {
      const sevenHoursAgo = new Date(baseTime.getTime() - 420 * 60 * 1000);
      const decision = checkSyncCooldown(sevenHoursAgo, "free", baseTime);

      expect(decision.allowed).toBe(true);
      expect(decision.remainingMinutes).toBe(0);
    });
  });

  describe("Paid plan cooldown (10 minutes)", () => {
    it("blocks sync for 'pro' plan when last sync was 3 minutes ago", () => {
      const threeMinutesAgo = new Date(baseTime.getTime() - 3 * 60 * 1000);
      const decision = checkSyncCooldown(threeMinutesAgo, "pro", baseTime);

      expect(decision.allowed).toBe(false);
      expect(decision.cooldownMinutes).toBe(PAID_PLAN_COOLDOWN_MINUTES);
      expect(decision.remainingMinutes).toBe(7);
    });

    it("blocks sync for 'agency' plan when last sync was 8 minutes ago", () => {
      const eightMinutesAgo = new Date(baseTime.getTime() - 8 * 60 * 1000);
      const decision = checkSyncCooldown(eightMinutesAgo, "agency", baseTime);

      expect(decision.allowed).toBe(false);
      expect(decision.remainingMinutes).toBe(2);
    });

    it("works when isPaid boolean is passed directly", () => {
      const fiveMinutesAgo = new Date(baseTime.getTime() - 5 * 60 * 1000);
      const decision = checkSyncCooldown(fiveMinutesAgo, true, baseTime);

      expect(decision.allowed).toBe(false);
      expect(decision.remainingMinutes).toBe(5);
    });

    it("allows sync when exactly 10 minutes have passed", () => {
      const tenMinutesAgo = new Date(baseTime.getTime() - 10 * 60 * 1000);
      const decision = checkSyncCooldown(tenMinutesAgo, "pro", baseTime);

      expect(decision.allowed).toBe(true);
      expect(decision.remainingMinutes).toBe(0);
    });

    it("allows sync when more than 10 minutes have passed", () => {
      const twentyMinutesAgo = new Date(baseTime.getTime() - 20 * 60 * 1000);
      const decision = checkSyncCooldown(twentyMinutesAgo, "pro", baseTime);

      expect(decision.allowed).toBe(true);
      expect(decision.remainingMinutes).toBe(0);
    });

    it("parses ISO date string input correctly", () => {
      const isoString = new Date(
        baseTime.getTime() - 4 * 60 * 1000,
      ).toISOString();
      const decision = checkSyncCooldown(isoString, "pro", baseTime);

      expect(decision.allowed).toBe(false);
      expect(decision.remainingMinutes).toBe(6);
    });
  });
});

describe("formatCooldownWait", () => {
  it("formats singular minute under 60 minutes", () => {
    expect(formatCooldownWait(1)).toBe(
      "Please wait 1 minute before syncing again.",
    );
  });

  it("formats plural minutes under 60 minutes", () => {
    expect(formatCooldownWait(15)).toBe(
      "Please wait 15 minutes before syncing again.",
    );
  });

  it("formats exact hours when remaining minutes is a multiple of 60", () => {
    expect(formatCooldownWait(60)).toBe(
      "You can sync again in 1 h. The free plan syncs every 6 hours, paid plans every 10 minutes.",
    );
    expect(formatCooldownWait(360)).toBe(
      "You can sync again in 6 h. The free plan syncs every 6 hours, paid plans every 10 minutes.",
    );
  });

  it("formats hours and minutes when remaining minutes is over 60 with non-zero remainder", () => {
    expect(formatCooldownWait(75)).toBe(
      "You can sync again in 1 h 15 min. The free plan syncs every 6 hours, paid plans every 10 minutes.",
    );
    expect(formatCooldownWait(359)).toBe(
      "You can sync again in 5 h 59 min. The free plan syncs every 6 hours, paid plans every 10 minutes.",
    );
  });
});

describe("hasNeverSyncedAccount", () => {
  const synced = new Date("2026-11-13T03:12:14Z");

  it("is true when a connected account has never been synced", () => {
    expect(
      hasNeverSyncedAccount([
        { status: "connected", lastLocationsSyncAt: synced },
        { status: "connected", lastLocationsSyncAt: null },
      ]),
    ).toBe(true);
  });

  it("is false when every connected account has been synced", () => {
    expect(
      hasNeverSyncedAccount([
        { status: "connected", lastLocationsSyncAt: synced },
      ]),
    ).toBe(false);
  });

  it("ignores accounts that are not connected (they cannot sync)", () => {
    expect(
      hasNeverSyncedAccount([
        { status: "expired", lastLocationsSyncAt: null },
        { status: "disconnected", lastLocationsSyncAt: null },
      ]),
    ).toBe(false);
  });

  it("is false with no accounts", () => {
    expect(hasNeverSyncedAccount([])).toBe(false);
  });
});
