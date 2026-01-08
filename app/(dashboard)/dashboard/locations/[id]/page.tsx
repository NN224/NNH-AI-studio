"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  Star,
  MessageSquare,
  Phone,
  Globe,
  MapPin,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Eye,
  Map,
  Calendar,
  ImageIcon,
  Edit,
  Zap,
} from "lucide-react";
import { cn, sanitizeUrl } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { calculateProfileScore } from "@/lib/profile/score-calculator";
import {
  getPerformanceMetrics,
  type PerformanceMetrics,
} from "@/app/actions/performance";
import { getLocationAction } from "@/app/actions/locations";

// ============================================================================
// Types
// ============================================================================

interface LocationData {
  id: string;
  locationName: string;
  primaryCategory: string | null;
  additionalCategories?: Array<{
    displayName: string;
    categoryId: string;
  }> | null;
  address: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
    regionCode?: string | null;
  } | null;
  latitude?: string | null;
  longitude?: string | null;
  serviceArea?: unknown | null;
  phone: string | null;
  websiteUrl: string | null;
  regularHours: {
    periods?: Array<{
      openDay?: string | null;
      openTime?: { hours?: number; minutes?: number } | null;
      closeDay?: string | null;
      closeTime?: { hours?: number; minutes?: number } | null;
    }> | null;
  } | null;
  description: string | null;
  averageRating: string | null;
  totalReviewCount: number | null;
  metadata: {
    logoUrl?: string | null;
    coverUrl?: string | null;
    mapsUri?: string | null;
  } | null;
  socialProfiles?: Record<string, string | null> | null;
  pendingReviewsCount?: number;
}

// ============================================================================
// Helper Functions
// ============================================================================

function getOpenStatus(
  regularHours: LocationData["regularHours"],
  t: (key: string, params?: Record<string, string>) => string,
): { isOpen: boolean; text: string } | null {
  if (!regularHours?.periods?.length) return null;

  const now = new Date();
  const days = [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
  ];
  const today = days[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const todayPeriods = regularHours.periods.filter((p) => p.openDay === today);
  if (todayPeriods.length === 0)
    return { isOpen: false, text: t("closed_today") };

  for (const period of todayPeriods) {
    const openHours = period.openTime?.hours ?? 0;
    const openMinutes = period.openTime?.minutes ?? 0;
    const closeHours = period.closeTime?.hours ?? 24;
    const closeMinutes = period.closeTime?.minutes ?? 0;

    const openTime = openHours * 60 + openMinutes;
    const closeTime = closeHours * 60 + closeMinutes;

    if (openHours === 0 && closeHours === 24) {
      return { isOpen: true, text: t("open_24h") };
    }

    if (currentMinutes >= openTime && currentMinutes < closeTime) {
      const closeFormatted = `${closeHours > 12 ? closeHours - 12 : closeHours}:${closeMinutes.toString().padStart(2, "0")} ${closeHours >= 12 ? "PM" : "AM"}`;
      return { isOpen: true, text: t("closes_at", { time: closeFormatted }) };
    }
  }

  return { isOpen: false, text: t("closed_today") };
}

function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
}

function getScoreStatus(
  score: number,
  t: (key: string) => string,
): { label: string; color: string; bgColor: string; message: string } {
  if (score >= 85) {
    return {
      label: t("excellent"),
      color: "text-emerald-400",
      bgColor: "bg-emerald-500/20 border-emerald-500/30",
      message: t("profile_optimized"),
    };
  }
  if (score >= 70) {
    return {
      label: t("good"),
      color: "text-blue-400",
      bgColor: "bg-blue-500/20 border-blue-500/30",
      message: t("profile_solid"),
    };
  }
  if (score >= 50) {
    return {
      label: t("needs_work"),
      color: "text-amber-400",
      bgColor: "bg-amber-500/20 border-amber-500/30",
      message: t("profile_needs_work"),
    };
  }
  return {
    label: t("poor"),
    color: "text-red-400",
    bgColor: "bg-red-500/20 border-red-500/30",
    message: t("profile_poor"),
  };
}

// ============================================================================
// Loading Skeleton
// ============================================================================

function OverviewSkeleton() {
  return (
    <div className="p-6 space-y-5">
      <div className="grid grid-cols-3 gap-5">
        <Skeleton className="col-span-2 h-44 rounded-2xl bg-zinc-900" />
        <Skeleton className="h-44 rounded-2xl bg-zinc-900" />
      </div>
      <div className="grid grid-cols-3 gap-5">
        <Skeleton className="h-48 rounded-2xl bg-zinc-900" />
        <Skeleton className="col-span-2 h-48 rounded-2xl bg-zinc-900" />
      </div>
      <div className="grid grid-cols-3 gap-5">
        <Skeleton className="col-span-2 h-40 rounded-2xl bg-zinc-900" />
        <Skeleton className="h-40 rounded-2xl bg-zinc-900" />
      </div>
    </div>
  );
}

// ============================================================================
// Business Score Hero Component (Unified Score)
// ============================================================================

function BusinessScoreHero({
  profileScore,
  rating,
  views,
  viewsTrend,
  actions,
  actionsTrend,
}: {
  profileScore: number;
  rating: number;
  views: number;
  viewsTrend: number;
  actions: number;
  actionsTrend: number;
}) {
  const t = useTranslations("location_overview");
  const status = getScoreStatus(profileScore, t);

  return (
    <div
      className={cn(
        "col-span-2 bg-gradient-to-br from-amber-500/10 via-zinc-900/50 to-zinc-900/50 border rounded-2xl p-5 relative overflow-hidden",
        status.bgColor,
      )}
    >
      {/* Background Glow */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl animate-pulse" />

      <div className="relative flex items-start justify-between">
        <div className="flex-1">
          {/* Status Badge */}
          <div
            className={cn(
              "inline-flex items-center gap-2 px-3 py-1.5 border rounded-full mb-3",
              status.bgColor,
            )}
          >
            <span
              className={cn(
                "w-2 h-2 rounded-full animate-pulse",
                status.color.replace("text-", "bg-"),
              )}
            />
            <span className={cn("text-xs font-medium", status.color)}>
              {t("profile")} {status.label}
            </span>
          </div>

          <h2 className="text-xl font-bold text-white mb-2">
            {status.message}
          </h2>
          <p className="text-zinc-400 text-sm mb-4 max-w-md">
            {profileScore >= 85
              ? t("great_job_profile", {
                  rating: rating > 0 ? rating.toFixed(1) : "",
                })
              : t("complete_profile_hint")}
          </p>

          {/* Key Metrics Inline */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                <Star className="w-5 h-5 text-amber-400" fill="currentColor" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">
                  {rating > 0 ? rating.toFixed(1) : "—"}
                </p>
                <p className="text-[10px] text-zinc-500">{t("rating")}</p>
              </div>
            </div>

            <div className="w-px h-8 bg-white/10" />

            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <Eye className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">
                  {formatNumber(views)}
                </p>
                <p className="text-[10px] text-zinc-500">
                  {t("views")}{" "}
                  {viewsTrend !== 0 && (
                    <span
                      className={
                        viewsTrend >= 0 ? "text-emerald-400" : "text-red-400"
                      }
                    >
                      {viewsTrend >= 0 ? "↑" : "↓"}
                      {Math.abs(viewsTrend)}%
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="w-px h-8 bg-white/10" />

            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">
                  {formatNumber(actions)}
                </p>
                <p className="text-[10px] text-zinc-500">
                  {t("actions")}{" "}
                  {actionsTrend !== 0 && (
                    <span
                      className={
                        actionsTrend >= 0 ? "text-emerald-400" : "text-red-400"
                      }
                    >
                      {actionsTrend >= 0 ? "↑" : "↓"}
                      {Math.abs(actionsTrend)}%
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Score Circle */}
        <div className="relative flex-shrink-0">
          <div className="w-28 h-28 relative">
            <svg className="w-28 h-28 transform -rotate-90">
              <circle
                cx="56"
                cy="56"
                r="48"
                stroke="#27272a"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="56"
                cy="56"
                r="48"
                stroke="url(#scoreGradient)"
                strokeWidth="8"
                fill="none"
                strokeDasharray="302"
                strokeDashoffset={302 - (302 * profileScore) / 100}
                strokeLinecap="round"
              />
              <defs>
                <linearGradient
                  id="scoreGradient"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" style={{ stopColor: "#f59e0b" }} />
                  <stop offset="100%" style={{ stopColor: "#f97316" }} />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold text-white">
                {profileScore}%
              </span>
              <span className="text-[10px] text-zinc-500">{t("profile")}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Reviews Summary Card (replaces ProfileCompletenessCard)
// ============================================================================

function ReviewsSummaryCard({
  totalReviews,
  rating,
  pendingReviews,
  locationId,
}: {
  totalReviews: number;
  rating: number;
  pendingReviews: number;
  locationId: string;
}) {
  const t = useTranslations("location_overview");
  return (
    <Link
      href={`/dashboard/locations/${locationId}/reviews`}
      className={cn(
        "bg-gradient-to-br border rounded-2xl p-5 flex flex-col transition-all hover:border-primary/50",
        pendingReviews > 0
          ? "from-amber-500/10 to-zinc-900/30 border-amber-500/30"
          : "from-zinc-900/50 to-zinc-900/30 border-white/10",
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-white font-semibold text-sm">{t("reviews")}</h3>
        {pendingReviews > 0 && (
          <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-[10px] font-medium rounded-full">
            {pendingReviews} {t("pending")}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 mb-3">
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={cn(
                "w-4 h-4",
                star <= Math.floor(rating)
                  ? "text-amber-400 fill-amber-400"
                  : "text-zinc-600",
              )}
            />
          ))}
        </div>
        <span className="text-xl font-bold text-white">
          {rating > 0 ? rating.toFixed(1) : "—"}
        </span>
      </div>

      <p className="text-zinc-400 text-sm mb-2">
        {t("total_reviews", { count: totalReviews })}
      </p>

      <div className="mt-auto flex items-center gap-2 text-primary text-xs font-medium">
        <MessageSquare className="w-3.5 h-3.5" />
        {pendingReviews > 0 ? t("reply_to_reviews") : t("view_all_reviews")}
        <ArrowRight className="w-3 h-3" />
      </div>
    </Link>
  );
}

// ============================================================================
// Priority Actions Component
// ============================================================================

function PriorityActionsCard({
  pendingReviews,
  lastPhotoDate,
  locationId,
}: {
  pendingReviews: number;
  lastPhotoDate?: Date | null;
  locationId: string;
}) {
  const t = useTranslations("location_overview");
  const daysSincePhoto = lastPhotoDate
    ? Math.floor(
        (Date.now() - new Date(lastPhotoDate).getTime()) /
          (1000 * 60 * 60 * 24),
      )
    : 30;

  return (
    <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold text-sm">
          {t("priority_actions")}
        </h3>
        <span className="text-zinc-600 text-xs">{t("today")}</span>
      </div>

      <div className="space-y-2">
        {/* Reviews Status */}
        <Link
          href={`/dashboard/locations/${locationId}/reviews`}
          className={cn(
            "flex items-center gap-3 p-2.5 border rounded-xl transition-colors",
            pendingReviews === 0
              ? "bg-emerald-500/10 border-emerald-500/20"
              : "bg-amber-500/10 border-amber-500/20 cursor-pointer hover:bg-amber-500/15",
          )}
        >
          <div
            className={cn(
              "w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0",
              pendingReviews === 0 ? "bg-emerald-500/20" : "bg-amber-500/20",
            )}
          >
            {pendingReviews === 0 ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-medium">{t("reviews")}</p>
            <p
              className={cn(
                "text-[10px]",
                pendingReviews === 0 ? "text-emerald-400" : "text-zinc-500",
              )}
            >
              {pendingReviews === 0
                ? t("all_caught_up")
                : t("need_response", { count: pendingReviews })}
            </p>
          </div>
          {pendingReviews > 0 && (
            <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
          )}
        </Link>

        {/* Photos Status */}
        <Link
          href={`/dashboard/locations/${locationId}/media`}
          className={cn(
            "flex items-center gap-3 p-2.5 border rounded-xl cursor-pointer transition-colors",
            daysSincePhoto < 7
              ? "bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/15"
              : "bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/15",
          )}
        >
          <div
            className={cn(
              "w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0",
              daysSincePhoto < 7 ? "bg-emerald-500/20" : "bg-amber-500/20",
            )}
          >
            <ImageIcon
              className={cn(
                "w-3.5 h-3.5",
                daysSincePhoto < 7 ? "text-emerald-400" : "text-amber-400",
              )}
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-medium">
              {t("add_fresh_photos")}
            </p>
            <p className="text-zinc-500 text-[10px]">
              {daysSincePhoto < 7
                ? t("recently_updated")
                : t("last_days_ago", { days: daysSincePhoto })}
            </p>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
        </Link>

        {/* Post Suggestion */}
        <Link
          href={`/dashboard/locations/${locationId}/posts`}
          className="flex items-center gap-3 p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl cursor-pointer hover:bg-blue-500/15 transition-colors"
        >
          <div className="w-7 h-7 bg-blue-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
            <Edit className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-medium">
              {t("create_a_post")}
            </p>
            <p className="text-zinc-500 text-[10px]">{t("boost_visibility")}</p>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
        </Link>
      </div>
    </div>
  );
}

// ============================================================================
// Week Comparison Component
// ============================================================================

function WeekComparisonCard({
  metrics,
}: {
  metrics: PerformanceMetrics | null;
}) {
  const t = useTranslations("location_overview");

  if (!metrics) {
    return (
      <div className="col-span-2 bg-zinc-900/50 border border-white/10 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-semibold text-sm">
            {t("this_week_vs_last")}
          </h3>
        </div>
        <div className="flex items-center justify-center h-32 text-zinc-500 text-sm">
          {t("loading_performance")}
        </div>
      </div>
    );
  }

  const comparisons = [
    {
      label: t("profile_views"),
      current: metrics.views.total,
      previous: metrics.previousPeriod.views,
      trend: metrics.views.trend,
    },
    {
      label: t("search_appearances"),
      current: metrics.views.desktop.search + metrics.views.mobile.search,
      previous: Math.round(
        (metrics.views.desktop.search + metrics.views.mobile.search) /
          (1 + metrics.views.trend / 100),
      ),
      trend: metrics.views.trend,
    },
    {
      label: t("total_actions"),
      current: metrics.actions.total,
      previous: metrics.previousPeriod.actions,
      trend: metrics.actions.trend,
    },
  ];

  return (
    <div className="col-span-2 bg-zinc-900/50 border border-white/10 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold text-sm">
          {t("this_week_vs_last")}
        </h3>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 bg-primary rounded-full" />{" "}
            {t("this_week")}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 bg-zinc-600 rounded-full" />{" "}
            {t("last_week")}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {comparisons.map((item) => (
          <div key={item.label} className="bg-zinc-800/50 rounded-xl p-3">
            <p className="text-zinc-500 text-[10px] mb-1.5">{item.label}</p>
            <div className="flex items-end justify-between mb-1.5">
              <div>
                <p className="text-lg font-bold text-white">
                  {formatNumber(item.current)}
                </p>
                <p className="text-[10px] text-zinc-600">
                  {formatNumber(item.previous)}
                </p>
              </div>
              <span
                className={cn(
                  "text-[10px] font-medium",
                  item.trend >= 0 ? "text-emerald-400" : "text-red-400",
                )}
              >
                {item.trend >= 0 ? "+" : ""}
                {item.trend}%
              </span>
            </div>
            <div className="space-y-1">
              <div
                className={cn(
                  "h-1.5 rounded-full",
                  item.trend >= 0 ? "bg-primary" : "bg-red-500",
                )}
                style={{
                  width: `${Math.min(100, Math.max(10, (item.current / Math.max(item.current, item.previous)) * 100))}%`,
                }}
              />
              <div
                className="h-1.5 bg-zinc-600 rounded-full"
                style={{
                  width: `${Math.min(100, Math.max(10, (item.previous / Math.max(item.current, item.previous)) * 100))}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Actions Breakdown Component
// ============================================================================

function ActionsBreakdownCard({
  metrics,
}: {
  metrics: PerformanceMetrics | null;
}) {
  const t = useTranslations("location_overview");

  if (!metrics) {
    return (
      <div className="col-span-2 bg-zinc-900/50 border border-white/10 rounded-2xl p-5">
        <h3 className="text-white font-semibold text-sm mb-4">
          {t("how_customers_interact")}
        </h3>
        <div className="flex items-center justify-center h-24 text-zinc-500 text-sm">
          {t("loading")}
        </div>
      </div>
    );
  }

  const actions = [
    {
      label: t("directions"),
      value: metrics.actions.directions,
      icon: Map,
      color: "emerald",
      trend: metrics.actions.trend,
    },
    {
      label: t("phone_calls"),
      value: metrics.actions.calls,
      icon: Phone,
      color: "blue",
      trend: metrics.actions.trend,
    },
    {
      label: t("website"),
      value: metrics.actions.website,
      icon: Globe,
      color: "purple",
      trend: metrics.actions.trend,
    },
    {
      label: t("bookings"),
      value: metrics.actions.bookings,
      icon: Calendar,
      color: "amber",
      trend: metrics.actions.trend,
    },
  ];

  return (
    <div className="col-span-2 bg-zinc-900/50 border border-white/10 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold text-sm">
          {t("how_customers_interact")}
        </h3>
        <span className="text-zinc-600 text-xs">{t("last_7_days")}</span>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {actions.map((action) => (
          <div
            key={action.label}
            className="text-center p-3 bg-zinc-800/30 rounded-xl hover:bg-zinc-800/50 transition-colors cursor-pointer group"
          >
            <div
              className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform",
                `bg-${action.color}-500/20`,
              )}
            >
              <action.icon
                className={cn("w-5 h-5", `text-${action.color}-400`)}
              />
            </div>
            <p className="text-xl font-bold text-white">
              {formatNumber(action.value)}
            </p>
            <p className="text-[10px] text-zinc-500 mb-0.5">{action.label}</p>
            <span
              className={cn(
                "text-[10px] font-medium",
                action.trend >= 0 ? "text-emerald-400" : "text-red-400",
              )}
            >
              {action.trend >= 0 ? "+" : ""}
              {action.trend}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Location Info Compact Component
// ============================================================================

function LocationInfoCard({ location }: { location: LocationData }) {
  const t = useTranslations("location_overview");
  const openStatus = getOpenStatus(location.regularHours, t);
  const safeWebsiteUrl = sanitizeUrl(location.websiteUrl);
  const safeMapsUri = sanitizeUrl(location.metadata?.mapsUri);

  return (
    <div className="bg-zinc-900/50 border border-white/10 rounded-2xl overflow-hidden">
      {/* Cover Image */}
      <div className="h-20 relative">
        {location.metadata?.coverUrl ? (
          <Image
            src={location.metadata.coverUrl}
            alt={location.locationName}
            fill
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-zinc-800 to-zinc-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 to-transparent" />

        {/* Logo & Name */}
        <div className="absolute bottom-2 left-3 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-zinc-900/80 border border-white/20 overflow-hidden">
            {location.metadata?.logoUrl ? (
              <Image
                src={location.metadata.logoUrl}
                alt={location.locationName}
                width={32}
                height={32}
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white/70">
                {location.locationName.charAt(0)}
              </div>
            )}
          </div>
          <div>
            <p className="text-white text-xs font-semibold truncate max-w-[140px]">
              {location.locationName.split("|")[0].trim()}
            </p>
            <p className="text-zinc-400 text-[10px]">
              {location.primaryCategory || t("business")}
            </p>
          </div>
        </div>

        {/* Status Badge */}
        {openStatus && (
          <div
            className={cn(
              "absolute top-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-medium text-white",
              openStatus.isOpen ? "bg-emerald-500/90" : "bg-zinc-600/90",
            )}
          >
            {openStatus.text}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <div className="space-y-1.5 text-[11px]">
          {location.address?.locality && (
            <div className="flex items-center gap-2 text-zinc-400">
              <MapPin className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">{location.address.locality}</span>
            </div>
          )}
          {location.phone && (
            <div className="flex items-center gap-2 text-zinc-400">
              <Phone className="w-3 h-3 flex-shrink-0" />
              <span>{location.phone}</span>
            </div>
          )}
          {safeWebsiteUrl && (
            <div className="flex items-center gap-2 text-primary">
              <Globe className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">
                {safeWebsiteUrl.replace(/^https?:\/\//, "").split("/")[0]}
              </span>
            </div>
          )}
        </div>

        {safeMapsUri && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full mt-2 h-7 text-[10px] bg-zinc-800 hover:bg-zinc-700"
            asChild
          >
            <a href={safeMapsUri} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-3 h-3 mr-1.5" />
              {t("view_on_google_maps")}
            </a>
          </Button>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export default function LocationOverviewPage() {
  const params = useParams();
  const locationId = params?.id as string;
  const t = useTranslations("location_overview");

  const [location, setLocation] = useState<LocationData | null>(null);
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      if (!locationId) return;

      try {
        // Fetch location data
        const result = await getLocationAction({ locationId });
        if (!result.success || !result.data?.location) {
          throw new Error(result.error || "Failed to fetch location");
        }
        setLocation(result.data.location as LocationData);

        // Fetch performance metrics
        try {
          const metricsResult = await getPerformanceMetrics({
            locationId,
            daysBack: 7,
          });
          if (metricsResult.success && metricsResult.data) {
            setMetrics(metricsResult.data);
          } else if (metricsResult.error) {
            console.warn("Performance metrics error:", metricsResult.error);
          }
        } catch (metricsError) {
          // Non-critical: metrics may not be available
          // This can happen if Business Profile Performance API is not enabled
          console.warn("Performance metrics not available:", metricsError);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, [locationId]);

  if (isLoading) return <OverviewSkeleton />;

  if (error || !location) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-white font-medium mb-2">
            {t("failed_to_load_location")}
          </p>
          <p className="text-zinc-500 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const rating = location.averageRating
    ? parseFloat(location.averageRating)
    : 0;
  const profileScore = calculateProfileScore({
    locationName: location.locationName,
    primaryCategory: location.primaryCategory,
    additionalCategories: location.additionalCategories ?? null,
    phone: location.phone,
    websiteUrl: location.websiteUrl,
    description: location.description,
    address: location.address,
    latitude: location.latitude ?? null,
    longitude: location.longitude ?? null,
    serviceArea: location.serviceArea ?? null,
    socialProfiles: location.socialProfiles ?? null,
    metadata: location.metadata,
  });
  const pendingReviews = location.pendingReviewsCount ?? 0;

  return (
    <div className="p-6 space-y-5">
      {/* TOP SECTION: Business Score Hero + Reviews Summary */}
      <div className="grid grid-cols-3 gap-5">
        <BusinessScoreHero
          profileScore={profileScore.percentage}
          rating={rating}
          views={metrics?.views.total ?? 0}
          viewsTrend={metrics?.views.trend ?? 0}
          actions={metrics?.actions.total ?? 0}
          actionsTrend={metrics?.actions.trend ?? 0}
        />
        <ReviewsSummaryCard
          totalReviews={location.totalReviewCount ?? 0}
          rating={rating}
          pendingReviews={pendingReviews}
          locationId={locationId}
        />
      </div>

      {/* MIDDLE SECTION: Priority Actions + This Week */}
      <div className="grid grid-cols-3 gap-5">
        <PriorityActionsCard
          pendingReviews={pendingReviews}
          locationId={locationId}
        />
        <WeekComparisonCard metrics={metrics} />
      </div>

      {/* BOTTOM SECTION: Actions Breakdown + Location Info */}
      <div className="grid grid-cols-3 gap-5">
        <ActionsBreakdownCard metrics={metrics} />
        <LocationInfoCard location={location} />
      </div>
    </div>
  );
}
