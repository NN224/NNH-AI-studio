import { describe, it, expect } from "@jest/globals";
import {
  isDuplicateSubscription,
  subscriptionSyncAction,
} from "@/lib/billing/subscription-sync";

describe("subscriptionSyncAction", () => {
  it("routes a canceled subscription to the downgrade path even when the stale event said active", () => {
    // The webhook re-fetches; a retried "active" event after deletion now
    // resolves to the real status, which must not upgrade.
    expect(subscriptionSyncAction("canceled")).toBe("downgrade");
  });

  it("routes incomplete_expired to the downgrade path", () => {
    expect(subscriptionSyncAction("incomplete_expired")).toBe("downgrade");
  });

  it.each(["active", "trialing", "past_due", "unpaid", "incomplete"] as const)(
    "applies a %s subscription",
    (status) => {
      expect(subscriptionSyncAction(status)).toBe("apply");
    },
  );
});

describe("isDuplicateSubscription", () => {
  it("flags a second paid subscription while the current one is still active", () => {
    expect(isDuplicateSubscription("active", "active")).toBe(true);
    expect(isDuplicateSubscription("trialing", "past_due")).toBe(true);
  });

  it("does not flag a replacement for an ended subscription", () => {
    expect(isDuplicateSubscription("active", "canceled")).toBe(false);
    expect(isDuplicateSubscription("active", "incomplete_expired")).toBe(false);
  });

  it("does not flag an incoming subscription that grants no access", () => {
    expect(isDuplicateSubscription("canceled", "active")).toBe(false);
    expect(isDuplicateSubscription("incomplete", "active")).toBe(false);
  });
});
