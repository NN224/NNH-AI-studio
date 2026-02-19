"use client";

import type React from "react";
import { useState, useEffect } from "react";
import type { ReactElement } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import {
  MapPin,
  Star,
  MessageSquare,
  Settings,
  ImageIcon,
  Newspaper,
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
import { getPerformanceMetrics } from "@/app/actions/performance";
import { toast } from "sonner";
import type { LocationData } from "./location-card";
import { logError } from "@/lib/logger";

interface CommandCenterCardProps {
  readonly location: LocationData;
}

// Get Open/Closed status with translations
function getOpenStatus(
  regularHours: LocationData["regularHours"],
  t: (key: string) => string,
): { isOpen: boolean; text: string } | null {
  if (
    regularHours?.periods === null ||
    regularHours?.periods === undefined ||
    regularHours.periods.length === 0
  )
    return null;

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
    return { isOpen: false, text: t("hours_closed_today") };

  for (const period of todayPeriods) {
    const openHours = period.openTime?.hours ?? 0;
    const openMinutes = period.openTime?.minutes ?? 0;
    const closeHours = period.closeTime?.hours ?? 24;
    const closeMinutes = period.closeTime?.minutes ?? 0;

    const openTime = openHours * 60 + openMinutes;
    const closeTime = closeHours * 60 + closeMinutes;

    if (openHours === 0 && closeHours === 24) {
      return { isOpen: true, text: t("hours_open_24h") };
    }

    if (currentMinutes >= openTime && currentMinutes < closeTime) {
      return { isOpen: true, text: t("hours_open_now") };
    }
  }

  return { isOpen: false, text: t("hours_closed") };
}

// Helper to calculate trend direction
function getTrendDirection(
  trendValue: number | undefined,
): "up" | "down" | "neutral" {
  if (trendValue === undefined) return "neutral";
  if (trendValue > 0) return "up";
  if (trendValue < 0) return "down";
  return "neutral";
}

// Helper to format trend value string
function formatTrendValue(trendValue: number | undefined): string | undefined {
  if (trendValue === undefined) return undefined;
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
function formatAddress(address: LocationData["address"]): string {
  if (!address) return "No address";
  return address.locality ?? address.addressLines?.[0] ?? "No address";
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
}: CommandCenterCardProps): React.JSX.Element {
  const t = useTranslations("commandCenter");
  const [isSyncing, setIsSyncing] = useState(false);
  const [performanceData, setPerformanceData] = useState<{
    totalViews: number;
    totalActions: number;
    viewsTrend: number;
    actionsTrend: number;
  } | null>(null);
  const [isLoadingPerformance, setIsLoadingPerformance] = useState(true);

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
  const openStatus = getOpenStatus(location.regularHours, t);
  const pendingReviews = location.pendingReviewsCount ?? 0;

  // Fetch performance data
  useEffect(() => {
    async function fetchPerformance(): Promise<void> {
      try {
        const result = await getPerformanceMetrics({
          locationId: location.id,
          daysBack: 7,
        });
        if (result.success && result.data) {
          const data = result.data;
          // Use the data structure from the action
          const totalViews = data.views.total;
          const totalActions = data.actions.total;
          const viewsTrend = data.views.trend;
          const actionsTrend = data.actions.trend;

          setPerformanceData({
            totalViews,
            totalActions,
            viewsTrend,
            actionsTrend,
          });
        }
      } catch (err) {
        logError("Failed to fetch performance:", err);
      } finally {
        setIsLoadingPerformance(false);
      }
    }
    void fetchPerformance();
  }, [location.id]);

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
        toast.success(`Syncing ${location.locationName}...`);
      } else {
        toast.error(result.error ?? "Sync failed");
      }
    } catch (err) {
      logError("Sync failed:", err);
      toast.error("Failed to start sync");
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
      className="bg-zinc-900/50 border border-orange-500 rounded-2xl overflow-hidden hover:border-primary/30 transition-all"
    >
      {/* Card Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/5">
        <div className="flex items-center gap-4">
          {/* Logo & Image Stack */}
          <div className="relative">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-zinc-800">
              {location.metadata?.coverUrl !== null &&
              location.metadata?.coverUrl !== undefined &&
              location.metadata.coverUrl !== "" ? (
                <Image
                  src={location.metadata.coverUrl}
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
            {location.metadata?.logoUrl !== null &&
              location.metadata?.logoUrl !== undefined &&
              location.metadata.logoUrl !== "" && (
                <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-lg bg-zinc-900 border-2 border-zinc-800 overflow-hidden">
                  <Image
                    src={location.metadata.logoUrl}
                    alt="Logo"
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
              <span
                className={cn(
                  "px-2 py-0.5 text-[10px] font-semibold rounded-full",
                  statusBadge.color,
                )}
              >
                {statusBadge.label}
              </span>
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
                {formatAddress(location.address)}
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
            disabled={isSyncing}
            title="Sync this location"
          >
            <RefreshCw className={cn("w-5 h-5", isSyncing && "animate-spin")} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-zinc-400 hover:text-white hover:bg-white/5"
            title="Settings"
            asChild
          >
            <Link href={`/dashboard/locations/${location.id}/settings`}>
              <Settings className="w-5 h-5" />
            </Link>
          </Button>
          <Button className="bg-primary hover:bg-primary/90 text-white" asChild>
            <Link href={`/dashboard/locations/${location.id}/overview`}>
              {t("view_dashboard")}
            </Link>
          </Button>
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
            isLoadingPerformance
              ? "..."
              : (performanceData?.totalViews ?? 0).toLocaleString()
          }
          suffix="7d"
          trend={getTrendDirection(performanceData?.viewsTrend)}
          trendValue={formatTrendValue(performanceData?.viewsTrend)}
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
            isLoadingPerformance
              ? "..."
              : (performanceData?.totalActions ?? 0).toLocaleString()
          }
          suffix="7d"
          trend={getTrendDirection(performanceData?.actionsTrend)}
          trendValue={formatTrendValue(performanceData?.actionsTrend)}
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
        <div className="flex items-center gap-2">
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
            <Link href={`/dashboard/locations/${location.id}/posts`}>
              <Newspaper className="w-3.5 h-3.5 mr-2" />
              {t("create_post")}
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-3 bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-xs font-medium"
            asChild
          >
            <Link href={`/dashboard/locations/${location.id}/media`}>
              <ImageIcon className="w-3.5 h-3.5 mr-2" />
              {t("add_photos")}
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
                  time: formatTimeAgo(new Date(location.lastSyncAt)),
                })
              : t("never_synced")}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

// Helper function to format time ago
function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}
