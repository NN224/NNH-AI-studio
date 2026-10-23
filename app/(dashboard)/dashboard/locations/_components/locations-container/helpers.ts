"use client";

import type { LocationData } from "../location-card";

export function calculateStats(locations: LocationData[]): {
  totalPending: number;
  locationWithMostPending: LocationData | undefined;
} {
  const totalPending = locations.reduce((sum, loc) => {
    return sum + (loc.pendingReviewsCount ?? 0);
  }, 0);

  // Find location with most pending reviews for insights
  const locationWithMostPending = locations.reduce((max, loc) => {
    const pending = loc.pendingReviewsCount ?? 0;
    const maxPending = max?.pendingReviewsCount ?? 0;
    return pending > maxPending ? loc : max;
  }, locations[0]);

  return { totalPending, locationWithMostPending };
}

export function formatTimeAgo(
  date: Date,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return t("time_just_now");
  if (diffMins < 60) {
    return diffMins === 1
      ? t("time_minutes_ago", { count: diffMins })
      : t("time_minutes_ago_plural", { count: diffMins });
  }
  if (diffHours < 24) {
    return diffHours === 1
      ? t("time_hours_ago", { count: diffHours })
      : t("time_hours_ago_plural", { count: diffHours });
  }
  return diffDays === 1
    ? t("time_days_ago", { count: diffDays })
    : t("time_days_ago_plural", { count: diffDays });
}
