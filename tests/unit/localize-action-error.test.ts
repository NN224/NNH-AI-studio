import { findActionErrorKey } from "@/lib/i18n/localize-action-error";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";


describe("findActionErrorKey", () => {
  it("maps a known English message to its key", () => {
    expect(findActionErrorKey("Review not found")).toEqual({
      key: "review_not_found",
    });
  });

  it("reads values out of dynamic messages", () => {
    expect(
      findActionErrorKey(
        "You can sync again in 5 h 45 min. The free plan syncs every 6 hours, paid plans every 10 minutes.",
      ),
    ).toEqual({ key: "p_cooldown_hours", values: { hours: 5, minutes: 45 } });
    expect(
      findActionErrorKey("Please wait 7 minutes before syncing again."),
    ).toEqual({ key: "p_cooldown_minutes", values: { minutes: 7 } });
    expect(
      findActionErrorKey(
        "You have used 15 of 15 this month. Upgrade to Pro for unlimited.",
      ),
    ).toEqual({ key: "p_quota_used", values: { used: 15, limit: 15 } });
  });

  it("leaves unknown messages and client-matched codes alone", () => {
    expect(findActionErrorKey("Something new")).toBeNull();
    expect(findActionErrorKey("Unauthorized")).toBeNull();
    expect(findActionErrorKey("RATE_LIMITED")).toBeNull();
  });

  it("has an Arabic value for every key", () => {
    const enKeys = Object.keys(en.action_errors).sort();
    const arKeys = Object.keys(ar.action_errors).sort();
    expect(arKeys).toEqual(enKeys);
  });
});
