import type {
  NotificationChannel,
  NotificationSettings,
} from "@/lib/services/notification-service";

export type NotificationToolPreferences = {
  emailEnabled: boolean;
  pushEnabled: boolean;
  dailyDigest: boolean;
  digestTime: string;
  negativeReviewAlerts: boolean;
  weeklyReport: boolean;
  urgentChannels: NotificationChannel[];
  newReviewChannels: NotificationChannel[];
};

type BuildNotificationChannelsParams = {
  emailEnabled: boolean;
  pushEnabled: boolean;
  includeInApp: boolean;
};

export function buildNotificationChannels({
  emailEnabled,
  pushEnabled,
  includeInApp,
}: BuildNotificationChannelsParams): NotificationChannel[] {
  const channels: NotificationChannel[] = [];

  if (pushEnabled) {
    channels.push("push");
  }

  if (emailEnabled) {
    channels.push("email");
  }

  if (includeInApp) {
    channels.push("in-app");
  }

  return channels;
}

export function mapNotificationSettingsToToolPreferences(
  settings: NotificationSettings,
): NotificationToolPreferences {
  return {
    emailEnabled:
      settings.urgentReviews.includes("email") ||
      settings.newReviews.includes("email"),
    pushEnabled:
      settings.urgentReviews.includes("push") ||
      settings.newReviews.includes("push"),
    dailyDigest: settings.dailyDigest,
    digestTime: settings.digestTime,
    negativeReviewAlerts: settings.urgentReviews.length > 0,
    weeklyReport: settings.weeklyReport,
    urgentChannels: settings.urgentReviews,
    newReviewChannels: settings.newReviews,
  };
}
