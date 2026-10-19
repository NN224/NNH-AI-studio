import { describe, expect, it } from "@jest/globals";
import {
  DISCONNECT_AFTER_PAUSED_DAYS,
  PAUSE_AFTER_INACTIVE_DAYS,
  decideLifecycleAction,
  disconnectDate,
  isSyncPaused,
} from "@/lib/account-lifecycle/policy";

const DAY_MS = 24 * 60 * 60 * 1000;
const BASE_NOW = new Date("2026-10-19T12:00:00.000Z");

describe("decideLifecycleAction", () => {
  // (a) if plan is not 'free': return syncPausedAt ? 'resume' : 'none'
  describe("rule (a): non-free plans", () => {
    it("returns 'none' for active pro user with no syncPausedAt", () => {
      const res = decideLifecycleAction({
        plan: "pro",
        hasConnectedGoogle: true,
        lastSignInAt: new Date(BASE_NOW.getTime() - 100 * DAY_MS),
        syncPausedAt: null,
        now: BASE_NOW,
      });
      expect(res).toBe("none");
    });

    it("returns 'resume' for pro user if syncPausedAt is present (e.g. upgraded while paused)", () => {
      const res = decideLifecycleAction({
        plan: "pro",
        hasConnectedGoogle: true,
        lastSignInAt: new Date(BASE_NOW.getTime() - 100 * DAY_MS),
        syncPausedAt: new Date(BASE_NOW.getTime() - 10 * DAY_MS),
        now: BASE_NOW,
      });
      expect(res).toBe("resume");
    });

    it("returns 'resume' for agency user if syncPausedAt is present", () => {
      const res = decideLifecycleAction({
        plan: "agency",
        hasConnectedGoogle: false,
        lastSignInAt: null,
        syncPausedAt: new Date(BASE_NOW.getTime() - 10 * DAY_MS),
        now: BASE_NOW,
      });
      expect(res).toBe("resume");
    });
  });

  // (b) if !hasConnectedGoogle: return syncPausedAt ? 'resume' : 'none'
  describe("rule (b): no connected google account", () => {
    it("returns 'none' when free user has no connected google account and no syncPausedAt", () => {
      const res = decideLifecycleAction({
        plan: "free",
        hasConnectedGoogle: false,
        lastSignInAt: new Date(BASE_NOW.getTime() - 100 * DAY_MS),
        syncPausedAt: null,
        now: BASE_NOW,
      });
      expect(res).toBe("none");
    });

    it("returns 'resume' when free user has no connected google account but has syncPausedAt", () => {
      const res = decideLifecycleAction({
        plan: "free",
        hasConnectedGoogle: false,
        lastSignInAt: new Date(BASE_NOW.getTime() - 100 * DAY_MS),
        syncPausedAt: new Date(BASE_NOW.getTime() - 10 * DAY_MS),
        now: BASE_NOW,
      });
      expect(res).toBe("resume");
    });
  });

  // (c) if syncPausedAt and lastSignInAt and lastSignInAt > syncPausedAt: 'resume'
  describe("rule (c): user signed in after sync was paused", () => {
    it("returns 'resume' when user signed in after syncPausedAt", () => {
      const pauseDate = new Date(BASE_NOW.getTime() - 20 * DAY_MS);
      const signInDate = new Date(BASE_NOW.getTime() - 5 * DAY_MS);
      const res = decideLifecycleAction({
        plan: "free",
        hasConnectedGoogle: true,
        lastSignInAt: signInDate,
        syncPausedAt: pauseDate,
        now: BASE_NOW,
      });
      expect(res).toBe("resume");
    });
  });

  // (d) if syncPausedAt and now - syncPausedAt >= 60 days: 'disconnect'
  describe("rule (d): 60-day disconnect boundary", () => {
    it("returns 'none' at 59 days after paused (under 60-day boundary)", () => {
      const pauseDate = new Date(BASE_NOW.getTime() - 59 * DAY_MS);
      const res = decideLifecycleAction({
        plan: "free",
        hasConnectedGoogle: true,
        lastSignInAt: new Date(BASE_NOW.getTime() - 90 * DAY_MS),
        syncPausedAt: pauseDate,
        now: BASE_NOW,
      });
      expect(res).toBe("none"); // falls through to (e)
    });

    it("returns 'disconnect' at exactly 60 days after paused", () => {
      const pauseDate = new Date(BASE_NOW.getTime() - 60 * DAY_MS);
      const res = decideLifecycleAction({
        plan: "free",
        hasConnectedGoogle: true,
        lastSignInAt: new Date(BASE_NOW.getTime() - 90 * DAY_MS),
        syncPausedAt: pauseDate,
        now: BASE_NOW,
      });
      expect(res).toBe("disconnect");
    });

    it("returns 'disconnect' when over 60 days after paused", () => {
      const pauseDate = new Date(BASE_NOW.getTime() - 75 * DAY_MS);
      const res = decideLifecycleAction({
        plan: "free",
        hasConnectedGoogle: true,
        lastSignInAt: null,
        syncPausedAt: pauseDate,
        now: BASE_NOW,
      });
      expect(res).toBe("disconnect");
    });
  });

  // (e) if syncPausedAt: 'none'
  describe("rule (e): already paused but not yet due for disconnect", () => {
    it("returns 'none' when paused 15 days ago and no sign in since", () => {
      const pauseDate = new Date(BASE_NOW.getTime() - 15 * DAY_MS);
      const res = decideLifecycleAction({
        plan: "free",
        hasConnectedGoogle: true,
        lastSignInAt: new Date(BASE_NOW.getTime() - 45 * DAY_MS),
        syncPausedAt: pauseDate,
        now: BASE_NOW,
      });
      expect(res).toBe("none");
    });
  });

  // (f) if lastSignInAt is null or now - lastSignInAt >= 30 days: 'pause'
  describe("rule (f): 30-day inactive pause boundary & never signed in", () => {
    it("returns 'pause' when user has never signed in (lastSignInAt is null)", () => {
      const res = decideLifecycleAction({
        plan: "free",
        hasConnectedGoogle: true,
        lastSignInAt: null,
        syncPausedAt: null,
        now: BASE_NOW,
      });
      expect(res).toBe("pause");
    });

    it("returns 'none' at 29 days of inactivity (under 30-day boundary)", () => {
      const res = decideLifecycleAction({
        plan: "free",
        hasConnectedGoogle: true,
        lastSignInAt: new Date(BASE_NOW.getTime() - 29 * DAY_MS),
        syncPausedAt: null,
        now: BASE_NOW,
      });
      expect(res).toBe("none"); // falls through to (g)
    });

    it("returns 'pause' at exactly 30 days of inactivity", () => {
      const res = decideLifecycleAction({
        plan: "free",
        hasConnectedGoogle: true,
        lastSignInAt: new Date(BASE_NOW.getTime() - 30 * DAY_MS),
        syncPausedAt: null,
        now: BASE_NOW,
      });
      expect(res).toBe("pause");
    });

    it("returns 'pause' at 40 days of inactivity", () => {
      const res = decideLifecycleAction({
        plan: "free",
        hasConnectedGoogle: true,
        lastSignInAt: new Date(BASE_NOW.getTime() - 40 * DAY_MS),
        syncPausedAt: null,
        now: BASE_NOW,
      });
      expect(res).toBe("pause");
    });
  });

  // (g) else 'none'
  describe("rule (g): active free user", () => {
    it("returns 'none' when user signed in 5 days ago", () => {
      const res = decideLifecycleAction({
        plan: "free",
        hasConnectedGoogle: true,
        lastSignInAt: new Date(BASE_NOW.getTime() - 5 * DAY_MS),
        syncPausedAt: null,
        now: BASE_NOW,
      });
      expect(res).toBe("none");
    });
  });
});

describe("disconnectDate", () => {
  it("adds exactly 60 days to pause date", () => {
    const pauseDate = new Date("2026-01-01T00:00:00.000Z");
    const dDate = disconnectDate(pauseDate);
    expect(dDate.getTime() - pauseDate.getTime()).toBe(
      DISCONNECT_AFTER_PAUSED_DAYS * DAY_MS,
    );
  });
});

describe("isSyncPaused", () => {
  it("returns false if syncPausedAt is null", () => {
    expect(isSyncPaused(null, null)).toBe(false);
    expect(isSyncPaused(null, new Date())).toBe(false);
  });

  it("returns true if syncPausedAt is set and lastSignInAt is null", () => {
    expect(isSyncPaused(new Date(), null)).toBe(true);
  });

  it("returns true if lastSignInAt is earlier than or equal to syncPausedAt", () => {
    const pause = new Date("2026-10-10T00:00:00.000Z");
    const earlier = new Date("2026-10-09T00:00:00.000Z");
    expect(isSyncPaused(pause, earlier)).toBe(true);
    expect(isSyncPaused(pause, pause)).toBe(true);
  });

  it("returns false if lastSignInAt is strictly greater than syncPausedAt", () => {
    const pause = new Date("2026-10-10T00:00:00.000Z");
    const later = new Date("2026-10-10T00:00:01.000Z");
    expect(isSyncPaused(pause, later)).toBe(false);
  });
});
