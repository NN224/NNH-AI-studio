import type { LocationData } from "../location-card";
import { getCurrentHoursStatus } from "@/lib/profile/opening-hours";

// Pure text helpers shared by the command center card parts.

export function getOpenStatus(
  regularHours: LocationData["regularHours"],
  specialHours: LocationData["specialHours"],
  locale: string,
  t: (key: string, values?: Record<string, string | number>) => string,
): { isOpen: boolean; text: string } | null {
  const normalizedSpecialHours =
    specialHours?.flatMap((specialHour) =>
      specialHour.startDate !== undefined
        ? [
            {
              startDate: specialHour.startDate,
              endDate: specialHour.endDate,
              isClosed: specialHour.isClosed,
              openTime: specialHour.openTime,
              closeTime: specialHour.closeTime,
            },
          ]
        : [],
    ) ?? [];

  const status = getCurrentHoursStatus(regularHours, normalizedSpecialHours);

  if (status === null) {
    return null;
  }

  if (status.statusKey === "open_24_hours") {
    return { isOpen: true, text: t("hours_open_24h") };
  }

  if (status.statusKey === "closed_today") {
    return { isOpen: false, text: t("hours_closed_today") };
  }

  if (status.statusKey === "closes_at" && status.closeTime) {
    const closingDate = new Date();
    closingDate.setHours(
      status.closeTime.hours ?? 0,
      status.closeTime.minutes ?? 0,
      0,
      0,
    );

    return {
      isOpen: true,
      text: t("hours_closes_at", {
        time: closingDate.toLocaleTimeString(locale, {
          hour: "numeric",
          minute: "2-digit",
        }),
      }),
    };
  }

  if (status.isOpen) {
    return { isOpen: true, text: t("hours_open_now") };
  }

  return { isOpen: false, text: t("hours_closed") };
}

// Helper to calculate trend direction
export function getTrendDirection(
  trendValue: number | null | undefined,
): "up" | "down" | "neutral" {
  if (trendValue === undefined || trendValue === null) return "neutral";
  if (trendValue > 0) return "up";
  if (trendValue < 0) return "down";
  return "neutral";
}

// Helper to format trend value string
export function formatTrendValue(
  trendValue: number | null | undefined,
): string | undefined {
  // null means no comparable previous period: show no percentage at all.
  if (trendValue === undefined || trendValue === null) return undefined;
  return `${trendValue >= 0 ? "+" : ""}${trendValue}%`;
}

// Helper to determine status badge
export function getStatusBadge(
  pendingReviews: number,
  rating: number,
  profilePercentage: number,
  t: (key: string) => string,
): { label: string; color: string } {
  if (pendingReviews > 5) {
    return {
      label: t("status_needs_attention"),
      color: "bg-amber-500/20 text-amber-400",
    };
  }
  if (rating < 3.5) {
    return {
      label: t("status_low_rating"),
      color: "bg-red-500/20 text-red-400",
    };
  }
  if (profilePercentage < 70) {
    return {
      label: t("status_incomplete_profile"),
      color: "bg-blue-500/20 text-blue-400",
    };
  }
  return {
    label: t("status_all_good"),
    color: "bg-emerald-500/20 text-emerald-400",
  };
}

// Helper to format address
export function formatAddress(
  address: LocationData["address"],
  t: (key: string) => string,
): string {
  if (!address) return t("no_address");
  return address.locality ?? address.addressLines?.[0] ?? t("no_address");
}
