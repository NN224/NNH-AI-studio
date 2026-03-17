import { describe, expect, it } from "@jest/globals";
import {
  buildNotificationChannels,
  mapNotificationSettingsToToolPreferences,
} from "@/lib/ai/tools/notification-preferences";

describe("notification tool preferences helpers", () => {
  it("builds notification channels with an in-app fallback", () => {
    expect(
      buildNotificationChannels({
        emailEnabled: false,
        pushEnabled: false,
        includeInApp: true,
      }),
    ).toEqual(["in-app"]);
  });

  it("maps stored notification settings to tool-friendly booleans", () => {
    expect(
      mapNotificationSettingsToToolPreferences({
        id: "settings-1",
        userId: "user-1",
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: false,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-02T00:00:00.000Z"),
      }),
    ).toEqual({
      emailEnabled: true,
      pushEnabled: true,
      dailyDigest: true,
      digestTime: "08:00",
      negativeReviewAlerts: true,
      weeklyReport: false,
      urgentChannels: ["push", "email"],
      newReviewChannels: ["in-app"],
    });
  });
});
