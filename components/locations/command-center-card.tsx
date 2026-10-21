"use client";

import type React from "react";
import { useState, useEffect } from "react";
import type { ReactElement } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion } from "framer-motion";
import Image from "next/image";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  MapPin,
  Star,
  MessageSquare,
  Settings,
  Edit,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Eye,
  MousePointerClick,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { calculateProfileScore } from "@/lib/profile/score-calculator";
import { getScoreColors } from "@/components/shared/profile-score";
import { triggerLocationSync } from "@/app/actions/sync-enhanced";
import { getLocationCardPerformance } from "@/app/actions/insights";
import { getCurrentHoursStatus } from "@/lib/profile/opening-hours";
import { toast } from "sonner";
import type { LocationData } from "./location-card";
import type { LocationPerformanceSummary } from "@/app/data/locations";
import { logError } from "@/lib/logger";

interface CommandCenterCardProps {
  readonly location: LocationData;
  readonly performance?: LocationPerformanceSummary | null;
}

// Get Open/Closed status with translations
function getOpenStatus(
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
function getTrendDirection(
  trendValue: number | null | undefined,
): "up" | "down" | "neutral" {
  if (trendValue === undefined || trendValue === null) return "neutral";
  if (trendValue > 0) return "up";
  if (trendValue < 0) return "down";
  return "neutral";
}

// Helper to format trend value string
function formatTrendValue(
  trendValue: number | null | undefined,
): string | undefined {
  // null means no comparable previous period: show no percentage at all.
  if (trendValue === undefined || trendValue === null) return undefined;
  return `${trendValue >= 0 ? "+" : ""}${trendValue}%`;
}

// Helper to determine status badge
function getStatusBadge(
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
function formatAddress(
  address: LocationData["address"],
  t: (key: string) => string,
): string {
  if (!address) return t("no_address");
  return address.locality ?? address.addressLines?.[0] ?? t("no_address");
}

// Helper to render rating stars
function renderStars(rating: number): ReactElement[] {
  const fullStars = Math.floor(rating);
  return Array.from({ length: 5 }, (_, i) => (
    <Star
      key={`star-${i}`}
      className={cn(
        "w-4 h-4",
        i < fullStars
          ? "text-amber-400 fill-amber-400"
          : "text-zinc-600 fill-zinc-600",
      )}
    />
  ));
}

// Stat Card Component
function StatCard({
  label,
  value,
  suffix,
  trend,
  trendValue,
  children,
}: {
  readonly label: string;
  readonly value: string | number;
  readonly suffix?: string;
  readonly trend?: "up" | "down" | "neutral";
  readonly trendValue?: string;
  readonly children?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="p-4 hover:bg-white/5 transition-colors cursor-pointer">
      <div className="flex items-center justify-between mb-2">
        <span className="text-zinc-500 text-xs font-medium uppercase tracking-wider">
          {label}
        </span>
        {trend !== null &&
          trend !== undefined &&
          trendValue !== null &&
          trendValue !== undefined &&
          trendValue !== "" && (
            <span
              className={cn(
                "flex items-center gap-0.5 text-xs",
                trend === "up" && "text-emerald-400",
                trend === "down" && "text-red-400",
                trend === "neutral" && "text-zinc-400",
              )}
            >
              {trend === "up" && <ArrowUp className="w-3 h-3" />}
              {trend === "down" && <ArrowDown className="w-3 h-3" />}
              {trendValue}
            </span>
          )}
      </div>
      <div className="flex items-baseline gap-2 mb-1">
        <span className="text-3xl font-bold text-white">{value}</span>
        {suffix !== null && suffix !== undefined && suffix !== "" && (
          <span className="text-zinc-500 text-sm">{suffix}</span>
        )}
      </div>
      {children}
    </div>
  );
}

export function CommandCenterCard({
  location,
  performance: cachedPerformance,
}: CommandCenterCardProps): React.JSX.Element {
  const t = useTranslations("commandCenter");
  const tCommon = useTranslations("common");
  const tPaused = useTranslations("location_paused");
  const locale = useLocale();
  const [isSyncing, setIsSyncing] = useState(false);
  const [performance, setPerformance] = useState(cachedPerformance ?? null);
  const isPaused =
    location.pausedAt !== null && location.pausedAt !== undefined;

  // Cached numbers render immediately; only a missing or day-old cache is
  // refreshed from Google, in the background.
  const needsRefresh =
    !isPaused &&
    (cachedPerformance === null ||
      cachedPerformance === undefined ||
      cachedPerformance.isStale);
  useEffect(() => {
    if (!needsRefresh) return;
    let cancelled = false;
    getLocationCardPerformance({ locationId: location.id })
      .then((result) => {
        if (cancelled || !result.success || !result.data) return;
        setPerformance({ ...result.data, isStale: false });
      })
      .catch((err: unknown) => {
        logError("Failed to refresh performance:", err);
      });
    return (): void => {
      cancelled = true;
    };
  }, [needsRefresh, location.id]);

  const rating =
    location.averageRating !== null &&
    location.averageRating !== undefined &&
    location.averageRating !== ""
      ? parseFloat(location.averageRating)
      : 0;
  const profileScore = calculateProfileScore({
    locationName: location.locationName,
    primaryCategory: location.primaryCategory ?? null,
    additionalCategories: location.additionalCategories ?? null,
    phone: location.phone ?? null,
    websiteUrl: location.websiteUrl ?? null,
    description: location.description ?? null,
    address: location.address ?? null,
    latitude: location.latitude ?? null,
    longitude: location.longitude ?? null,
    serviceArea: location.serviceArea ?? null,
    socialProfiles: location.socialProfiles ?? null,
    metadata: location.metadata ?? null,
  });
  const scoreColors = getScoreColors(profileScore.percentage);
  const openStatus = getOpenStatus(
    location.regularHours,
    location.specialHours,
    locale,
    t,
  );
  const pendingReviews = location.pendingReviewsCount ?? 0;

  // Handle sync for this location
  const handleSync = async (): Promise<void> => {
    setIsSyncing(true);
    try {
      const result = await triggerLocationSync({
        locationId: location.id,
        syncReviews: true,
        syncMedia: false,
      });

      if (result.success) {
        toast.success(
          t("syncing_location", { location: location.locationName }),
        );
      } else {
        toast.error(result.error ?? t("sync_failed"));
      }
    } catch (err) {
      logError("Sync failed:", err);
      toast.error(t("sync_start_failed"));
    } finally {
      setIsSyncing(false);
    }
  };

  const statusBadge = getStatusBadge(
    pendingReviews,
    rating,
    profileScore.percentage,
    t,
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-zinc-900/50 border border-border rounded-2xl overflow-hidden hover:border-primary/30 transition-all"
    >
      {/* Card Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/5">
        <div className="flex items-center gap-4">
          {/* Logo & Image Stack */}
          <div className="relative">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-zinc-800">
              {(location.coverUrl ?? location.metadata?.coverUrl ?? "") !==
              "" ? (
                <Image
                  src={(location.coverUrl ?? location.metadata?.coverUrl)!}
                  alt={location.locationName}
                  width={64}
                  height={64}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center">
                  <span className="text-2xl font-bold text-primary">
                    {location.locationName.charAt(0)}
                  </span>
                </div>
              )}
            </div>
            {(location.logoUrl ?? location.metadata?.logoUrl ?? "") !== "" && (
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-lg bg-zinc-900 border-2 border-zinc-800 overflow-hidden">
                <Image
                  src={(location.logoUrl ?? location.metadata?.logoUrl)!}
                  alt={tCommon("logo_alt")}
                  width={28}
                  height={28}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-white font-semibold line-clamp-1">
                {location.locationName}
              </h3>
              {isPaused ? (
                <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  {tPaused("badge")}
                </span>
              ) : (
                <span
                  className={cn(
                    "px-2 py-0.5 text-[10px] font-semibold rounded-full",
                    statusBadge.color,
                  )}
                >
                  {statusBadge.label}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-sm">
              {location.primaryCategory !== null &&
                location.primaryCategory !== undefined &&
                location.primaryCategory !== "" && (
                  <span className="text-zinc-500">
                    {location.primaryCategory}
                  </span>
                )}
              <span className="text-zinc-700">•</span>
              <span className="text-zinc-400 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {formatAddress(location.address, t)}
              </span>
              {openStatus && (
                <>
                  <span className="text-zinc-700">•</span>
                  <span
                    className={cn(
                      "flex items-center gap-1",
                      openStatus.isOpen ? "text-emerald-400" : "text-zinc-500",
                    )}
                  >
                    <span
                      className={cn(
                        "w-1.5 h-1.5 rounded-full",
                        openStatus.isOpen ? "bg-emerald-400" : "bg-zinc-500",
                      )}
                    />
                    {openStatus.text}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-zinc-400 hover:text-white hover:bg-white/5"
            onClick={() => void handleSync()}
            disabled={isSyncing || isPaused}
            title={t("sync_this_location")}
          >
            <RefreshCw className={cn("w-5 h-5", isSyncing && "animate-spin")} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-zinc-400 hover:text-white hover:bg-white/5"
            title={t("settings")}
            asChild
          >
            <Link href={`/dashboard/locations/${location.id}/settings`}>
              <Settings className="w-5 h-5" />
            </Link>
          </Button>
          {isPaused ? (
            <Button
              className="bg-amber-500 hover:bg-amber-600 text-black font-semibold"
              asChild
            >
              <Link href="/pricing">{tPaused("resume_cta")}</Link>
            </Button>
          ) : (
            <Button
              className="bg-primary hover:bg-primary/90 text-white"
              asChild
            >
              <Link href={`/dashboard/locations/${location.id}/overview`}>
                {t("view_dashboard")}
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-x divide-white/5">
        {/* Rating */}
        <StatCard
          label={t("rating")}
          value={rating > 0 ? rating.toFixed(1) : "—"}
        >
          <div className="flex gap-0.5">{renderStars(rating)}</div>
        </StatCard>

        {/* Reviews */}
        <StatCard
          label={t("reviews")}
          value={location.totalReviewCount ?? 0}
          suffix={t("total")}
        >
          {pendingReviews > 0 && (
            <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-xs font-medium rounded">
              {pendingReviews} {t("pending")}
            </span>
          )}
        </StatCard>

        {/* Views */}
        <StatCard
          label={t("views")}
          value={
            performance !== null && performance !== undefined
              ? performance.totalViews.toLocaleString()
              : "—"
          }
          suffix="7d"
          trend={getTrendDirection(performance?.viewsTrend)}
          trendValue={formatTrendValue(performance?.viewsTrend)}
        >
          <div className="flex items-center gap-1 text-zinc-500">
            <Eye className="w-3 h-3" />
            <span className="text-xs">{t("maps_and_search")}</span>
          </div>
        </StatCard>

        {/* Actions */}
        <StatCard
          label={t("actions")}
          value={
            performance !== null && performance !== undefined
              ? performance.totalActions.toLocaleString()
              : "—"
          }
          suffix="7d"
          trend={getTrendDirection(performance?.actionsTrend)}
          trendValue={formatTrendValue(performance?.actionsTrend)}
        >
          <div className="flex items-center gap-1 text-zinc-500">
            <MousePointerClick className="w-3 h-3" />
            <span className="text-xs">{t("calls_clicks_dir")}</span>
          </div>
        </StatCard>

        {/* Profile Score */}
        <div className="p-4 hover:bg-white/5 transition-colors cursor-pointer">
          <div className="flex items-center justify-between mb-2">
            <span className="text-zinc-500 text-xs font-medium uppercase tracking-wider">
              {t("profile")}
            </span>
            <span className={cn("text-xs", scoreColors.text)}>
              {profileScore.percentage >= 85 ? t("complete") : t("incomplete")}
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className={cn("text-3xl font-bold", scoreColors.text)}>
              {profileScore.percentage}%
            </span>
          </div>
          <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${profileScore.percentage}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className={cn("h-full rounded-full", scoreColors.bg)}
            />
          </div>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <div className="p-3 bg-zinc-800/30 border-t border-white/5 flex items-center justify-between">
        <div className={cn("flex items-center gap-2", isPaused && "invisible")}>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-3 bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-xs font-medium"
            asChild
          >
            <Link href={`/dashboard/locations/${location.id}/reviews`}>
              <MessageSquare className="w-3.5 h-3.5 mr-2" />
              {t("reply_to_reviews")}
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-3 bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-xs font-medium"
            asChild
          >
            <Link href={`/dashboard/locations/${location.id}/profile`}>
              <Edit className="w-3.5 h-3.5 mr-2" />
              {t("edit_profile")}
            </Link>
          </Button>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span>
            {location.lastSyncAt !== null && location.lastSyncAt !== undefined
              ? t("last_synced", {
                  time: formatTimeAgo(new Date(location.lastSyncAt), locale, t),
                })
              : t("never_synced")}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

// Helper function to format time ago
function formatTimeAgo(
  date: Date,
  locale: string,
  t: (key: string, values?: Record<string, string | number>) => string,
): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return t("just_now");
  if (diffMins < 60) return t("minutes_ago", { count: diffMins });
  if (diffHours < 24) return t("hours_ago", { count: diffHours });
  if (diffDays < 7) return t("days_ago", { count: diffDays });

  return date.toLocaleDateString(locale);
}
