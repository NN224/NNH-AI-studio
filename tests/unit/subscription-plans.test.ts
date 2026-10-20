import { describe, expect, it } from "@jest/globals";
import {
  calculateProPrice,
  canAddLocation,
  getMaxLocations,
  getPlanFeatures,
  getPlanLimits,
  normalizePlan,
  PRO_PRICING,
  SUBSCRIPTION_PLANS,
} from "@/lib/config/subscription-plans";

/**
 * Per-location pricing (2026-10-19): one free location limited by features,
 * then $19 for the first paid location and $12 for each additional one.
 * The legacy "starter" tier maps to pro; legacy paid accounts without a
 * Stripe quantity keep their old caps (starter 1, pro 3).
 */

describe("normalizePlan", () => {
  it("treats starter as pro and unknown values as free", () => {
    expect(normalizePlan("starter")).toBe("pro");
    expect(normalizePlan("pro")).toBe("pro");
    expect(normalizePlan("agency")).toBe("agency");
    expect(normalizePlan("free")).toBe("free");
    expect(normalizePlan(null)).toBe("free");
    expect(normalizePlan(undefined)).toBe("free");
    expect(normalizePlan("enterprise")).toBe("free");
  });
});

describe("calculateProPrice", () => {
  it("charges the first location at full price and the rest at the add-on rate", () => {
    expect(calculateProPrice(1, "month")).toBe(1900);
    expect(calculateProPrice(2, "month")).toBe(3100);
    expect(calculateProPrice(3, "month")).toBe(4300);
    expect(calculateProPrice(10, "month")).toBe(12700);
  });

  it("uses the yearly rates for yearly billing", () => {
    expect(calculateProPrice(1, "year")).toBe(19000);
    expect(calculateProPrice(3, "year")).toBe(
      PRO_PRICING.firstLocationYearly +
        2 * PRO_PRICING.additionalLocationYearly,
    );
  });

  it("returns 0 for no locations and ignores fractions", () => {
    expect(calculateProPrice(0, "month")).toBe(0);
    expect(calculateProPrice(-2, "month")).toBe(0);
    expect(calculateProPrice(2.9, "month")).toBe(3100);
  });

  it("keeps three locations cheaper than the retired Growth plan", () => {
    expect(calculateProPrice(3, "month")).toBeLessThan(4900);
  });
});

describe("getMaxLocations", () => {
  it("gives free accounts exactly one location", () => {
    expect(getMaxLocations("free", 0)).toBe(1);
    expect(getMaxLocations("free", 5)).toBe(1);
  });

  it("uses the paid quantity for pro accounts", () => {
    expect(getMaxLocations("pro", 4)).toBe(4);
    expect(getMaxLocations("starter", 2)).toBe(2);
  });

  it("keeps legacy caps for paid accounts with no quantity yet", () => {
    expect(getMaxLocations("starter", 0)).toBe(1);
    expect(getMaxLocations("pro", 0)).toBe(3);
  });

  it("never caps agency accounts", () => {
    expect(getMaxLocations("agency", 0)).toBe(Infinity);
  });
});

describe("canAddLocation", () => {
  it("compares the current count with the resolved cap", () => {
    expect(canAddLocation(0, "free", 0)).toBe(true);
    expect(canAddLocation(1, "free", 0)).toBe(false);
    expect(canAddLocation(3, "pro", 4)).toBe(true);
    expect(canAddLocation(4, "pro", 4)).toBe(false);
    expect(canAddLocation(999, "agency", 0)).toBe(true);
  });
});

describe("plan matrix", () => {
  it("lets free users analyse reviews and draft replies, but not automate", () => {
    const free = getPlanFeatures("free");
    expect(free.ai).toBe(true);
    expect(free.autoReply).toBe(false);
    expect(free.dailyBrief).toBe(false);
    expect(free.weeklyBrief).toBe(true);
    expect(free.semanticSearch).toBe(false);
  });

  it("caps free usage at the agreed monthly numbers", () => {
    const quotas = getPlanLimits("free");
    expect(quotas.aiRepliesPerMonth).toBe(15);
    expect(quotas.chatMessagesPerMonth).toBe(20);
    expect(quotas.postsPerMonth).toBe(5);
    expect(quotas.aiPostWritesPerMonth).toBe(5);
    expect(quotas.syncIntervalHours).toBe(24);
    expect(quotas.briefDraftsPerRun).toBe(3);
  });

  it("gives pro unlimited usage and hourly sync", () => {
    const quotas = getPlanLimits("starter");
    expect(quotas.aiRepliesPerMonth).toBe(Infinity);
    expect(quotas.chatMessagesPerMonth).toBe(Infinity);
    expect(quotas.aiPostWritesPerMonth).toBe(Infinity);
    expect(quotas.syncIntervalHours).toBe(1);
    expect(quotas.briefDraftsPerRun).toBe(5);
    expect(getPlanFeatures("pro").autoReply).toBe(true);
    expect(getPlanFeatures("pro").dailyBrief).toBe(true);
    expect(getPlanFeatures("pro").weeklyBrief).toBe(false);
  });

  it("exposes exactly the three effective plans", () => {
    expect(Object.keys(SUBSCRIPTION_PLANS).sort()).toEqual([
      "agency",
      "free",
      "pro",
    ]);
  });
});
