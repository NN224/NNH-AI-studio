"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import {
  Star,
  MessageSquare,
  TrendingUp,
  Clock,
  Phone,
  Globe,
  MapPin,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ExternalLink,
  Eye,
  Map,
  MousePointerClick,
  Calendar,
  ImageIcon,
  Edit,
  Zap,
} from "lucide-react";
import { cn, sanitizeUrl } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { calculateProfileScore } from "@/lib/profile/score-calculator";
import { getScoreColors, getScoreLabel } from "@/components/shared/profile-score";
import { getPerformanceMetrics, type PerformanceMetrics } from "@/app/actions/performance";

// ============================================================================
// Types
// ============================================================================

interface LocationData {
  id: string;
  locationName: string;
  primaryCategory: string | null;
  additionalCategories?: Array<{ displayName: string; categoryId: string }> | null;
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

function getOpenStatus(regularHours: LocationData["regularHours"]): { isOpen: boolean; text: string } | null {
  if (!regularHours?.periods?.length) return null;

  const now = new Date();
  const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const today = days[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const todayPeriods = regularHours.periods.filter((p) => p.openDay === today);
  if (todayPeriods.length === 0) return { isOpen: false, text: "Closed today" };

  for (const period of todayPeriods) {
    const openHours = period.openTime?.hours ?? 0;
    const openMinutes = period.openTime?.minutes ?? 0;
    const closeHours = period.closeTime?.hours ?? 24;
    const closeMinutes = period.closeTime?.minutes ?? 0;

    const openTime = openHours * 60 + openMinutes;
    const closeTime = closeHours * 60 + closeMinutes;

    if (openHours === 0 && closeHours === 24) {
      return { isOpen: true, text: "Open 24h" };
    }

    if (currentMinutes >= openTime && currentMinutes < closeTime) {
      const closeFormatted = `${closeHours > 12 ? closeHours - 12 : closeHours}:${closeMinutes.toString().padStart(2, "0")} ${closeHours >= 12 ? "PM" : "AM"}`;
      return { isOpen: true, text: `Closes ${closeFormatted}` };
    }
  }

  return { isOpen: false, text: "Closed" };
}

function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
}

function getHealthStatus(score: number): { label: string; color: string; bgColor: string; message: string } {
  if (score >= 90) {
    return {
      label: "Excellent",
      color: "text-emerald-400",
      bgColor: "bg-emerald-500/20 border-emerald-500/30",
      message: "Your business is thriving! Keep up the great work.",
    };
  }
  if (score >= 70) {
    return {
      label: "Good",
      color: "text-blue-400",
      bgColor: "bg-blue-500/20 border-blue-500/30",
      message: "Your business is doing well, with room for improvement.",
    };
  }
  if (score >= 50) {
    return {
      label: "Needs Attention",
      color: "text-amber-400",
      bgColor: "bg-amber-500/20 border-amber-500/30",
      message: "Your business is doing okay, but could be better.",
    };
  }
  return {
    label: "Critical",
    color: "text-red-400",
    bgColor: "bg-red-500/20 border-red-500/30",
    message: "Your business needs immediate attention.",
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
// Health Score Hero Component
// ============================================================================

function HealthScoreHero({
  healthScore,
  rating,
  ratingTrend,
  views,
  viewsTrend,
  actions,
  actionsTrend,
}: {
  healthScore: number;
  rating: number;
  ratingTrend: number;
  views: number;
  viewsTrend: number;
  actions: number;
  actionsTrend: number;
}) {
  const status = getHealthStatus(healthScore);

  return (
    <div className={cn(
      "col-span-2 bg-gradient-to-br from-amber-500/10 via-zinc-900/50 to-zinc-900/50 border rounded-2xl p-5 relative overflow-hidden",
      status.bgColor
    )}>
      {/* Background Glow */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl animate-pulse" />

      <div className="relative flex items-start justify-between">
        <div className="flex-1">
          {/* Health Badge */}
          <div className={cn(
            "inline-flex items-center gap-2 px-3 py-1.5 border rounded-full mb-3",
            status.bgColor
          )}>
            <span className={cn("w-2 h-2 rounded-full animate-pulse", status.color.replace("text-", "bg-"))} />
            <span className={cn("text-xs font-medium", status.color)}>{status.label}</span>
          </div>

          <h2 className="text-xl font-bold text-white mb-2">{status.message}</h2>
          <p className="text-zinc-400 text-sm mb-4 max-w-md">
            {viewsTrend >= 0 
              ? `Your visibility is growing (+${viewsTrend}% views)${ratingTrend < 0 ? `, but your rating dropped to ${rating.toFixed(1)}. Focus on improving customer experience.` : "."}`
              : `Your visibility dropped (${viewsTrend}% views). Consider posting more content and engaging with reviews.`
            }
          </p>

          {/* Key Metrics Inline */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                <Star className="w-5 h-5 text-amber-400" fill="currentColor" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">{rating > 0 ? rating.toFixed(1) : "—"}</p>
                <p className="text-[10px] text-zinc-500">
                  Rating{" "}
                  <span className={ratingTrend >= 0 ? "text-emerald-400" : "text-red-400"}>
                    {ratingTrend >= 0 ? "↑" : "↓"}{Math.abs(ratingTrend).toFixed(1)}
                  </span>
                </p>
              </div>
            </div>

            <div className="w-px h-8 bg-white/10" />

            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <Eye className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">{formatNumber(views)}</p>
                <p className="text-[10px] text-zinc-500">
                  Views{" "}
                  <span className={viewsTrend >= 0 ? "text-emerald-400" : "text-red-400"}>
                    {viewsTrend >= 0 ? "↑" : "↓"}{Math.abs(viewsTrend)}%
                  </span>
                </p>
              </div>
            </div>

            <div className="w-px h-8 bg-white/10" />

            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">{formatNumber(actions)}</p>
                <p className="text-[10px] text-zinc-500">
                  Actions{" "}
                  <span className={actionsTrend >= 0 ? "text-emerald-400" : "text-red-400"}>
                    {actionsTrend >= 0 ? "↑" : "↓"}{Math.abs(actionsTrend)}%
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Health Score Circle */}
        <div className="relative flex-shrink-0">
          <div className="w-28 h-28 relative">
            <svg className="w-28 h-28 transform -rotate-90">
              <circle cx="56" cy="56" r="48" stroke="#27272a" strokeWidth="8" fill="none" />
              <circle
                cx="56"
                cy="56"
                r="48"
                stroke="url(#healthGradient)"
                strokeWidth="8"
                fill="none"
                strokeDasharray="302"
                strokeDashoffset={302 - (302 * healthScore) / 100}
                strokeLinecap="round"
              />
              <defs>
                <linearGradient id="healthGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" style={{ stopColor: "#f59e0b" }} />
                  <stop offset="100%" style={{ stopColor: "#f97316" }} />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold text-white">{healthScore}</span>
              <span className="text-[10px] text-zinc-500">Health</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Profile Completeness Component
// ============================================================================

function ProfileCompletenessCard({ score, status }: { score: number; status: string }) {
  const isComplete = score === 100;
  const color = isComplete ? "emerald" : score >= 80 ? "blue" : score >= 60 ? "amber" : "red";

  return (
    <div className={cn(
      "bg-gradient-to-br border rounded-2xl p-5 flex flex-col items-center justify-center text-center",
      isComplete 
        ? "from-emerald-500/20 to-emerald-500/5 border-emerald-500/30"
        : "from-zinc-900/50 to-zinc-900/30 border-white/10"
    )}>
      <div className="w-20 h-20 relative mb-3">
        <svg className="w-20 h-20 transform -rotate-90">
          <circle cx="40" cy="40" r="34" stroke="#27272a" strokeWidth="6" fill="none" />
          <circle
            cx="40"
            cy="40"
            r="34"
            stroke={isComplete ? "#10b981" : "#f97316"}
            strokeWidth="6"
            fill="none"
            strokeDasharray="214"
            strokeDashoffset={214 - (214 * score) / 100}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn("text-2xl font-bold", `text-${color}-400`)}>{score}%</span>
        </div>
      </div>
      <p className="text-white font-semibold text-sm">
        {isComplete ? "Profile Complete!" : "Profile Strength"}
      </p>
      <p className="text-zinc-500 text-xs">{status}</p>
      <span className={cn(
        "mt-2 px-2 py-0.5 text-[10px] font-medium rounded-full",
        `bg-${color}-500/20 text-${color}-400`
      )}>
        {isComplete ? "Excellent" : status}
      </span>
    </div>
  );
}

// ============================================================================
// Priority Actions Component
// ============================================================================

function PriorityActionsCard({
  pendingReviews,
  lastPhotoDate,
  profileScore,
  locationId,
}: {
  pendingReviews: number;
  lastPhotoDate?: Date | null;
  profileScore: number;
  locationId: string;
}) {
  const daysSincePhoto = lastPhotoDate 
    ? Math.floor((Date.now() - new Date(lastPhotoDate).getTime()) / (1000 * 60 * 60 * 24))
    : 30;

  return (
    <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold text-sm">Priority Actions</h3>
        <span className="text-zinc-600 text-xs">Today</span>
      </div>

      <div className="space-y-2">
        {/* Reviews Status */}
        <Link
          href={`/dashboard/locations/${locationId}/reviews`}
          className={cn(
            "flex items-center gap-3 p-2.5 border rounded-xl transition-colors",
            pendingReviews === 0
              ? "bg-emerald-500/10 border-emerald-500/20"
              : "bg-amber-500/10 border-amber-500/20 cursor-pointer hover:bg-amber-500/15"
          )}
        >
          <div className={cn(
            "w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0",
            pendingReviews === 0 ? "bg-emerald-500/20" : "bg-amber-500/20"
          )}>
            {pendingReviews === 0 ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-medium">Reviews</p>
            <p className={cn("text-[10px]", pendingReviews === 0 ? "text-emerald-400" : "text-zinc-500")}>
              {pendingReviews === 0 ? "All caught up!" : `${pendingReviews} need response`}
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
              : "bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/15"
          )}
        >
          <div className={cn(
            "w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0",
            daysSincePhoto < 7 ? "bg-emerald-500/20" : "bg-amber-500/20"
          )}>
            <ImageIcon className={cn("w-3.5 h-3.5", daysSincePhoto < 7 ? "text-emerald-400" : "text-amber-400")} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-medium">Add fresh photos</p>
            <p className="text-zinc-500 text-[10px]">
              {daysSincePhoto < 7 ? "Recently updated" : `Last: ${daysSincePhoto} days ago`}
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
            <p className="text-white text-xs font-medium">Create a post</p>
            <p className="text-zinc-500 text-[10px]">Boost visibility</p>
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

function WeekComparisonCard({ metrics }: { metrics: PerformanceMetrics | null }) {
  if (!metrics) {
    return (
      <div className="col-span-2 bg-zinc-900/50 border border-white/10 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-semibold text-sm">This Week vs Last Week</h3>
        </div>
        <div className="flex items-center justify-center h-32 text-zinc-500 text-sm">
          Loading performance data...
        </div>
      </div>
    );
  }

  const comparisons = [
    {
      label: "Profile Views",
      current: metrics.views.total,
      previous: metrics.previousPeriod.views,
      trend: metrics.views.trend,
    },
    {
      label: "Search Appearances",
      current: metrics.views.desktop.search + metrics.views.mobile.search,
      previous: Math.round((metrics.views.desktop.search + metrics.views.mobile.search) / (1 + metrics.views.trend / 100)),
      trend: metrics.views.trend,
    },
    {
      label: "Total Actions",
      current: metrics.actions.total,
      previous: metrics.previousPeriod.actions,
      trend: metrics.actions.trend,
    },
  ];

  return (
    <div className="col-span-2 bg-zinc-900/50 border border-white/10 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold text-sm">This Week vs Last Week</h3>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 bg-primary rounded-full" /> This week
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 bg-zinc-600 rounded-full" /> Last week
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {comparisons.map((item) => (
          <div key={item.label} className="bg-zinc-800/50 rounded-xl p-3">
            <p className="text-zinc-500 text-[10px] mb-1.5">{item.label}</p>
            <div className="flex items-end justify-between mb-1.5">
              <div>
                <p className="text-lg font-bold text-white">{formatNumber(item.current)}</p>
                <p className="text-[10px] text-zinc-600">{formatNumber(item.previous)}</p>
              </div>
              <span className={cn(
                "text-[10px] font-medium",
                item.trend >= 0 ? "text-emerald-400" : "text-red-400"
              )}>
                {item.trend >= 0 ? "+" : ""}{item.trend}%
              </span>
            </div>
            <div className="space-y-1">
              <div
                className={cn("h-1.5 rounded-full", item.trend >= 0 ? "bg-primary" : "bg-red-500")}
                style={{ width: `${Math.min(100, Math.max(10, (item.current / Math.max(item.current, item.previous)) * 100))}%` }}
              />
              <div
                className="h-1.5 bg-zinc-600 rounded-full"
                style={{ width: `${Math.min(100, Math.max(10, (item.previous / Math.max(item.current, item.previous)) * 100))}%` }}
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

function ActionsBreakdownCard({ metrics }: { metrics: PerformanceMetrics | null }) {
  if (!metrics) {
    return (
      <div className="col-span-2 bg-zinc-900/50 border border-white/10 rounded-2xl p-5">
        <h3 className="text-white font-semibold text-sm mb-4">How customers interact with you</h3>
        <div className="flex items-center justify-center h-24 text-zinc-500 text-sm">
          Loading...
        </div>
      </div>
    );
  }

  const actions = [
    {
      label: "Directions",
      value: metrics.actions.directions,
      icon: Map,
      color: "emerald",
      trend: metrics.actions.trend,
    },
    {
      label: "Phone Calls",
      value: metrics.actions.calls,
      icon: Phone,
      color: "blue",
      trend: metrics.actions.trend,
    },
    {
      label: "Website",
      value: metrics.actions.website,
      icon: Globe,
      color: "purple",
      trend: metrics.actions.trend,
    },
    {
      label: "Bookings",
      value: metrics.actions.bookings,
      icon: Calendar,
      color: "amber",
      trend: metrics.actions.trend,
    },
  ];

  return (
    <div className="col-span-2 bg-zinc-900/50 border border-white/10 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold text-sm">How customers interact with you</h3>
        <span className="text-zinc-600 text-xs">Last 7 days</span>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {actions.map((action) => (
          <div
            key={action.label}
            className="text-center p-3 bg-zinc-800/30 rounded-xl hover:bg-zinc-800/50 transition-colors cursor-pointer group"
          >
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform",
              `bg-${action.color}-500/20`
            )}>
              <action.icon className={cn("w-5 h-5", `text-${action.color}-400`)} />
            </div>
            <p className="text-xl font-bold text-white">{formatNumber(action.value)}</p>
            <p className="text-[10px] text-zinc-500 mb-0.5">{action.label}</p>
            <span className={cn(
              "text-[10px] font-medium",
              action.trend >= 0 ? "text-emerald-400" : "text-red-400"
            )}>
              {action.trend >= 0 ? "+" : ""}{action.trend}%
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
  const openStatus = getOpenStatus(location.regularHours);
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
            <p className="text-zinc-400 text-[10px]">{location.primaryCategory || "Business"}</p>
          </div>
        </div>

        {/* Status Badge */}
        {openStatus && (
          <div className={cn(
            "absolute top-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-medium text-white",
            openStatus.isOpen ? "bg-emerald-500/90" : "bg-zinc-600/90"
          )}>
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
              <span className="truncate">{safeWebsiteUrl.replace(/^https?:\/\//, "").split("/")[0]}</span>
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
              View on Google Maps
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
  const router = useRouter();
  const locationId = params?.id as string;

  const [location, setLocation] = useState<LocationData | null>(null);
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      if (!locationId) return;

      try {
        // Fetch location data
        const locationRes = await fetch(`/api/locations/${locationId}`);
        if (!locationRes.ok) throw new Error("Failed to fetch location");
        const locationData = await locationRes.json();
        setLocation(locationData);

        // Fetch performance metrics
        try {
          const metricsResult = await getPerformanceMetrics({ locationId, daysBack: 7 });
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
          <p className="text-white font-medium mb-2">Failed to load location</p>
          <p className="text-zinc-500 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const rating = location.averageRating ? parseFloat(location.averageRating) : 0;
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

  // Calculate health score (combination of profile + rating + activity)
  const healthScore = Math.min(100, Math.round(
    (profileScore.percentage * 0.4) +
    (rating > 0 ? (rating / 5) * 100 * 0.4 : 50 * 0.4) +
    (metrics ? Math.min(100, metrics.views.trend + 50) * 0.2 : 50 * 0.2)
  ));

  return (
    <div className="p-6 space-y-5">
      {/* TOP SECTION: Health Status Hero + Profile Completeness */}
      <div className="grid grid-cols-3 gap-5">
        <HealthScoreHero
          healthScore={healthScore}
          rating={rating}
          ratingTrend={0} // TODO: Calculate from historical data
          views={metrics?.views.total ?? 0}
          viewsTrend={metrics?.views.trend ?? 0}
          actions={metrics?.actions.total ?? 0}
          actionsTrend={metrics?.actions.trend ?? 0}
        />
        <ProfileCompletenessCard
          score={profileScore.percentage}
          status={getScoreLabel(profileScore.percentage)}
        />
      </div>

      {/* MIDDLE SECTION: Priority Actions + This Week */}
      <div className="grid grid-cols-3 gap-5">
        <PriorityActionsCard
          pendingReviews={pendingReviews}
          profileScore={profileScore.percentage}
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
