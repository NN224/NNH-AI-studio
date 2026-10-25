"use client";

import type React from "react";
import type { ReactElement } from "react";
import { useState } from "react";
import Image from "next/image";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useLocale, useTranslations } from "next-intl";
import {
  MapPin,
  Settings,
  RefreshCw,
  Star,
  Eye,
  MousePointerClick,
  ArrowRight,
  LayoutDashboard,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Edit,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { calculateProfileScore } from "@/lib/profile/score-calculator";
import { triggerLocationSync } from "@/app/actions/sync-enhanced";
import { toast } from "sonner";
import { logError } from "@/lib/logger";
import { getScoreColors } from "../profile-score";
import type { LocationData } from "../location-card";
import type { LocationPerformanceSummary } from "@/app/data/locations";
import { usePerformanceRefresh } from "./use-performance-refresh";
import {
  getOpenStatus,
  getStatusBadge,
  formatAddress,
  formatTrendValue,
} from "./helpers";

function renderStars(rating: number): ReactElement[] {
  const fullStars = Math.floor(rating);
  return Array.from({ length: 5 }, (_, i) => (
    <Star
      key={`showcase-star-${i}`}
      className={cn(
        "size-4",
        i < fullStars
          ? "text-warning fill-warning-bg"
          : "text-muted-foreground/30 fill-muted-foreground/10",
      )}
    />
  ));
}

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

interface SingleLocationShowcaseProps {
  readonly location: LocationData;
  readonly performance?: LocationPerformanceSummary | null;
}

export function SingleLocationShowcase({
  location,
  performance: cachedPerformance,
}: SingleLocationShowcaseProps): React.JSX.Element {
  const t = useTranslations("commandCenter");
  const tCommon = useTranslations("common");
  const tPaused = useTranslations("location_paused");
  const locale = useLocale();
  const [isSyncing, setIsSyncing] = useState(false);

  const performance = usePerformanceRefresh({
    locationId: location.id,
    isPaused: location.pausedAt !== null && location.pausedAt !== undefined,
    cachedPerformance,
  });
  const isPaused =
    location.pausedAt !== null && location.pausedAt !== undefined;

  const rating =
    location.averageRating !== null &&
    location.averageRating !== undefined &&
    location.averageRating !== ""
      ? parseFloat(location.averageRating)
      : 0;

  const pendingReviews = location.pendingReviewsCount ?? 0;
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

  const statusBadge = getStatusBadge(
    pendingReviews,
    rating,
    profileScore.percentage,
    t,
  );

  const openStatus = getOpenStatus(
    location.regularHours,
    location.specialHours,
    locale,
    t,
  );

  const handleSync = async (): Promise<void> => {
    if (isSyncing || isPaused) return;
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
    } catch (error) {
      logError("SingleLocationShowcase:handleSync", error);
      toast.error(t("sync_start_failed"));
    } finally {
      setIsSyncing(false);
    }
  };

  const coverUrl = location.coverUrl ?? location.metadata?.coverUrl ?? "";
  const logoUrl = location.logoUrl ?? location.metadata?.logoUrl ?? coverUrl;

  return (
    <div className="w-full">
      <Card className="overflow-hidden border border-border/70 shadow-sm bg-card hover:shadow-md transition-shadow duration-200">
        {/* 1. Full-Width Panoramic Cover Banner */}
        <div className="relative h-44 sm:h-52 md:h-60 w-full overflow-hidden bg-muted">
          {coverUrl !== "" ? (
            <>
              <Image
                src={coverUrl}
                alt={location.locationName}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 1024px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/30" />
            </>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-muted to-muted/60 flex items-center justify-center">
              <span className="text-7xl font-bold text-muted-foreground/15 select-none">
                {location.locationName.charAt(0)}
              </span>
            </div>
          )}

          {/* Floating Badges & Actions over banner */}
          <div className="absolute inset-x-0 top-0 p-4 flex items-center justify-between gap-3 z-10">
            <div className="flex flex-wrap items-center gap-2">
              {isPaused ? (
                <span className="px-3 py-1 text-xs font-semibold rounded-full bg-warning-bg text-primary-foreground shadow-xs">
                  {tPaused("badge")}
                </span>
              ) : (
                <span className="px-3 py-1 text-xs font-semibold rounded-full shadow-xs backdrop-blur-md bg-background/95 text-foreground border border-border/40 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-success-bg" />
                  {statusBadge.label}
                </span>
              )}

              {openStatus && (
                <span className="px-3 py-1 text-xs font-medium rounded-full bg-black/60 text-background backdrop-blur-md flex items-center gap-1.5 shadow-xs">
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full",
                      openStatus.isOpen ? "bg-success-bg" : "bg-ui-5",
                    )}
                  />
                  {openStatus.text}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => void handleSync()}
                disabled={isSyncing || isPaused}
                title={t("sync_this_location")}
                aria-label={t("sync_this_location")}
                className="size-8 rounded-full bg-black/50 hover:bg-black/70 text-background backdrop-blur-md border border-background/20 transition-colors"
              >
                <RefreshCw
                  className={cn("size-4", isSyncing && "animate-spin")}
                />
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                title={t("settings")}
                aria-label={t("settings")}
                asChild
                className="size-8 rounded-full bg-black/50 hover:bg-black/70 text-background backdrop-blur-md border border-background/20 transition-colors"
              >
                <Link href={`/dashboard/locations/${location.id}/settings`}>
                  <Settings className="size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>

        {/* 2. Main Content Body */}
        <div className="p-6 space-y-6">
          {/* Identity & Rating Row */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 -mt-12 sm:-mt-14 relative z-10">
            <div className="flex items-end gap-4 min-w-0">
              <div className="size-20 sm:size-24 rounded-2xl bg-card border-4 border-background shadow-md overflow-hidden shrink-0">
                {logoUrl !== "" ? (
                  <Image
                    src={logoUrl}
                    alt={tCommon("logo_alt")}
                    width={96}
                    height={96}
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="size-full flex items-center justify-center font-bold text-2xl bg-muted text-foreground">
                    {location.locationName.charAt(0)}
                  </div>
                )}
              </div>

              <div className="space-y-1 pb-1 min-w-0">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground truncate">
                  {location.locationName}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {location.primaryCategory && (
                    <span className="font-semibold text-foreground/90 px-2.5 py-0.5 rounded-md bg-muted/80">
                      {location.primaryCategory}
                    </span>
                  )}
                  <span
                    className="flex items-center gap-1.5 truncate max-w-full"
                    dir="auto"
                  >
                    <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">
                      {formatAddress(location.address, t)}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Rating summary box */}
            <div className="shrink-0 flex items-center gap-3 px-4 py-2 rounded-xl bg-muted/30 border border-border/60 self-start md:self-end">
              <div className="text-2xl sm:text-3xl font-extrabold tabular-nums text-foreground">
                {rating > 0 ? rating.toFixed(1) : "—"}
              </div>
              <div>
                <div className="flex items-center gap-0.5 mb-0.5">
                  {renderStars(rating)}
                </div>
                <span className="text-2xs text-muted-foreground font-medium">
                  {location.totalReviewCount ?? 0} {t("reviews")}
                </span>
              </div>
            </div>
          </div>

          {/* Operational Pulse Notice */}
          {pendingReviews > 0 ? (
            <div className="p-3.5 rounded-xl bg-warning-bg/10 border border-warning-border/40 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <AlertCircle className="size-5 text-warning shrink-0" />
                <span className="text-xs sm:text-sm font-semibold text-warning">
                  {pendingReviews} {t("pending")}
                </span>
              </div>
              <Button size="xs" variant="outline" asChild className="shrink-0">
                <Link href={`/dashboard/locations/${location.id}/reviews`}>
                  <MessageSquare className="size-3.5 me-1.5" />
                  <span>{t("reply_to_reviews")}</span>
                </Link>
              </Button>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-success-bg/10 border border-success-border/30 flex items-center gap-2.5">
              <CheckCircle2 className="size-4 text-success shrink-0" />
              <span className="text-xs sm:text-sm font-medium text-success">
                {t("status_all_good")}
              </span>
            </div>
          )}

          {/* 3 Metrics Row: Views, Actions, Profile */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {/* Views */}
            <div className="p-4 rounded-xl bg-muted/20 border border-border/60 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                <span className="flex items-center gap-1.5 font-medium">
                  <Eye className="size-3.5 shrink-0" />
                  <span>{t("views")} (7d)</span>
                </span>
                {performance?.viewsTrend !== undefined &&
                  performance?.viewsTrend !== null && (
                    <span
                      className={cn(
                        "font-semibold text-2xs tabular-nums px-1.5 py-0.5 rounded",
                        performance.viewsTrend >= 0
                          ? "bg-success-bg/10 text-success"
                          : "bg-danger-bg/10 text-danger",
                      )}
                    >
                      {formatTrendValue(performance.viewsTrend)}
                    </span>
                  )}
              </div>
              <div className="text-2xl font-bold text-foreground tabular-nums">
                {performance ? performance.totalViews.toLocaleString() : "—"}
              </div>
              <span className="text-2xs text-muted-foreground mt-1">
                {t("maps_and_search")}
              </span>
            </div>

            {/* Actions */}
            <div className="p-4 rounded-xl bg-muted/20 border border-border/60 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                <span className="flex items-center gap-1.5 font-medium">
                  <MousePointerClick className="size-3.5 shrink-0" />
                  <span>{t("actions")} (7d)</span>
                </span>
                {performance?.actionsTrend !== undefined &&
                  performance?.actionsTrend !== null && (
                    <span
                      className={cn(
                        "font-semibold text-2xs tabular-nums px-1.5 py-0.5 rounded",
                        performance.actionsTrend >= 0
                          ? "bg-success-bg/10 text-success"
                          : "bg-danger-bg/10 text-danger",
                      )}
                    >
                      {formatTrendValue(performance.actionsTrend)}
                    </span>
                  )}
              </div>
              <div className="text-2xl font-bold text-foreground tabular-nums">
                {performance ? performance.totalActions.toLocaleString() : "—"}
              </div>
              <span className="text-2xs text-muted-foreground mt-1">
                {t("calls_clicks_dir")}
              </span>
            </div>

            {/* Profile Completion */}
            <div className="p-4 rounded-xl bg-muted/20 border border-border/60 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                <span className="flex items-center gap-1.5 font-medium">
                  <Sparkles className="size-3.5 shrink-0" />
                  <span>{t("profile")}</span>
                </span>
                <span
                  className={cn(
                    "font-semibold tabular-nums text-2xs",
                    scoreColors.text,
                  )}
                >
                  {profileScore.percentage >= 85
                    ? t("complete")
                    : t("incomplete")}
                </span>
              </div>
              <div className="text-2xl font-bold text-foreground tabular-nums">
                {profileScore.percentage}%
              </div>
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden mt-2">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    scoreColors.bg,
                  )}
                  style={{ width: `${profileScore.percentage}%` }}
                />
              </div>
            </div>
          </div>

          {/* 4. Full-Width Action Footer */}
          <div className="pt-4 border-t border-border/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                size="lg"
                className="h-10 px-4 font-semibold text-xs sm:text-sm"
                disabled={isPaused}
                asChild
              >
                <Link href={`/dashboard/locations/${location.id}/overview`}>
                  <LayoutDashboard className="size-4 me-2" />
                  <span>{t("view_dashboard")}</span>
                  <ArrowRight className="size-4 ms-2 rtl:rotate-180" />
                </Link>
              </Button>

              <Button
                variant="outline"
                size="lg"
                className="h-10 px-4 text-xs sm:text-sm"
                disabled={isPaused}
                asChild
              >
                <Link href={`/dashboard/locations/${location.id}/reviews`}>
                  <MessageSquare className="size-4 me-2" />
                  <span>{t("reply_to_reviews")}</span>
                </Link>
              </Button>

              <Button
                variant="outline"
                size="lg"
                className="h-10 px-4 text-xs sm:text-sm"
                disabled={isPaused}
                asChild
              >
                <Link href={`/dashboard/locations/${location.id}/profile`}>
                  <Edit className="size-4 me-2" />
                  <span>{t("edit_profile")}</span>
                </Link>
              </Button>
            </div>

            <div className="text-2xs text-muted-foreground">
              {location.lastSyncAt !== null && location.lastSyncAt !== undefined
                ? t("last_synced", {
                    time: formatTimeAgo(
                      new Date(location.lastSyncAt),
                      locale,
                      t,
                    ),
                  })
                : t("never_synced")}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
