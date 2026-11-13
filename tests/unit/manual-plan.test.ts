import { describe, expect, it } from "@jest/globals";
import { isManualPlanExpired, normalizeGrant } from "@/lib/billing/manual-plan";
import { UserFacingError } from "@/lib/errors";

const now = new Date("2026-11-13T10:00:00.000Z");

describe("normalizeGrant", () => {
  it("keeps the locations for pro and ends at the close of the chosen day", () => {
    expect(
      normalizeGrant({ plan: "pro", locations: 12, until: "2027-01-31" }, now),
    ).toEqual({
      plan: "pro",
      paidLocations: 12,
      until: new Date("2027-01-31T23:59:59.999Z"),
    });
  });

  it("stores 0 locations for agency whatever was sent", () => {
    expect(
      normalizeGrant(
        { plan: "agency", locations: 40, until: "2027-01-31" },
        now,
      ).paidLocations,
    ).toBe(0);
    expect(
      normalizeGrant({ plan: "agency", until: "2027-01-31" }, now)
        .paidLocations,
    ).toBe(0);
  });

  it("requires locations for pro", () => {
    expect(() =>
      normalizeGrant({ plan: "pro", until: "2027-01-31" }, now),
    ).toThrow(UserFacingError);
  });

  it("refuses today, past days and impossible dates", () => {
    for (const until of ["2026-11-13", "2026-11-12", "2027-02-30", "x"]) {
      expect(() => normalizeGrant({ plan: "agency", until }, now)).toThrow(
        UserFacingError,
      );
    }
  });

  it("accepts tomorrow and refuses more than 3 years ahead", () => {
    expect(() =>
      normalizeGrant({ plan: "agency", until: "2026-11-14" }, now),
    ).not.toThrow();
    expect(() =>
      normalizeGrant({ plan: "agency", until: "2029-11-12" }, now),
    ).not.toThrow();
    expect(() =>
      normalizeGrant({ plan: "agency", until: "2029-11-14" }, now),
    ).toThrow(UserFacingError);
  });
});

describe("isManualPlanExpired", () => {
  it("is false without a grant and before the end", () => {
    expect(isManualPlanExpired(null, now)).toBe(false);
    expect(isManualPlanExpired(new Date("2026-11-14T00:00:00Z"), now)).toBe(
      false,
    );
  });

  it("is true once the end has passed", () => {
    expect(isManualPlanExpired(new Date("2026-11-13T09:59:59Z"), now)).toBe(
      true,
    );
    expect(isManualPlanExpired(now, now)).toBe(true);
  });
});
