import { describe, expect, it } from "@jest/globals";
import {
  resolveAddLocationAction,
  type AddLocationState,
} from "@/lib/locations/add-location-action";

const base: AddLocationState = {
  google: "connected",
  connected: 1,
  max: 1,
  plan: "free",
  hasStripeCustomer: false,
};

describe("resolveAddLocationAction", () => {
  it("sends an account without Google to connect it first", () => {
    expect(resolveAddLocationAction({ ...base, google: "none" }).kind).toBe(
      "connect",
    );
  });

  it("sends an expired Google link to reconnect, whatever the plan", () => {
    expect(
      resolveAddLocationAction({ ...base, google: "expired", connected: 0 }),
    ).toEqual({ kind: "reconnect", href: "/dashboard/settings?tab=connected" });
  });

  it("imports when the plan still has room", () => {
    expect(
      resolveAddLocationAction({ ...base, plan: "pro", connected: 2, max: 3 }),
    ).toEqual({ kind: "import", href: "/dashboard/locations?pick=1" });
  });

  it("imports on unlimited plans", () => {
    expect(
      resolveAddLocationAction({ ...base, plan: "agency", max: null }).kind,
    ).toBe("import");
  });

  it("asks a full free account to upgrade instead of re-syncing", () => {
    expect(resolveAddLocationAction(base)).toEqual({
      kind: "upgrade",
      href: "/pricing",
    });
  });

  it("sends a full paid Stripe customer to billing to add a location", () => {
    expect(
      resolveAddLocationAction({
        ...base,
        plan: "pro",
        hasStripeCustomer: true,
      }).kind,
    ).toBe("add_to_plan");
  });

  it("sends a full hand-granted paid plan to contact us", () => {
    expect(resolveAddLocationAction({ ...base, plan: "pro" }).kind).toBe(
      "contact",
    );
  });
});
