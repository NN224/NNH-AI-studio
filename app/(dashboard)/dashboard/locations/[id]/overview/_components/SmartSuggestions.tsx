"use client";

import { useMemo } from "react";

/**
 * SmartSuggestions — Data-driven next steps
 *
 * Each suggestion is data-driven and links directly to the relevant action page.
 * Shows 'Everything looks good' only when no suggestions apply AND profile is complete.
 */

import {
  MessageSquare,
  TrendingDown,
  Sparkles,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { cn, formatLocaleNumber } from "@/lib/utils";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { calculateProfileScore } from "@/lib/profile/score-calculator";
import type { LocationDetail } from "@/app/data/locations";
import type { PeriodComparison } from "@/lib/google/types/performance";

// ============================================================================
// Types
// ============================================================================

interface Suggestion {
  id: string;
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
  title: string;
  detail: string;
  href: string;
  priority: "high" | "medium" | "low";
}

// ============================================================================
// Suggestion Generator
// ============================================================================

function generateSuggestions(
  location: LocationDetail,
  comparison: PeriodComparison | null,
  t: (key: string, params?: Record<string, string | number>) => string,
  locale: string,
): Suggestion[] {
  const suggestions: Suggestion[] = [];
  const locationId = location.id;
  const pendingReviews = location.pendingReviewsCount ?? 0;
  const viewsChange = comparison?.changes.views.total ?? 0;
  const directions = comparison?.currentPeriod.actions.directions ?? 0;

  // Calculate profile completeness score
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
    metadata: {
      ...location.metadata,
      logoUrl: location.logoUrl ?? location.metadata?.logoUrl ?? null,
      coverUrl: location.coverUrl ?? location.metadata?.coverUrl ?? null,
      mapsUri: location.metadata?.mapsUri ?? null,
    },
  });

  const isProfileComplete =
    profileScore.percentage === 100 || profileScore.improvements.length === 0;

  // 1. Pending reviews (HIGH priority) - only when there are pending reviews
  if (pendingReviews > 0) {
    suggestions.push({
      id: "reply-reviews",
      icon: MessageSquare,
      iconColor: "text-red-400",
      iconBg: "bg-red-500/10",
      title: t("suggest_reply_reviews"),
      detail: t("suggest_reply_reviews_detail", { count: pendingReviews }),
      href: `/dashboard/locations/${locationId}/reviews`,
      priority: "high",
    });
  }

  // 2. Complete your profile (HIGH priority when score < 80)
  if (profileScore.percentage < 80) {
    suggestions.push({
      id: "complete-profile",
      icon: CheckCircle2,
      iconColor: "text-amber-400",
      iconBg: "bg-amber-500/10",
      title: t("suggest_complete_profile"),
      detail: t("suggest_complete_profile_detail", {
        score: profileScore.percentage,
      }),
      href: `/dashboard/locations/${locationId}/profile`,
      priority: "high",
    });
  }

  // 3. Views dropped significantly (MEDIUM priority — contextual)
  if (comparison && viewsChange < -20) {
    suggestions.push({
      id: "views-drop",
      icon: TrendingDown,
      iconColor: "text-zinc-400",
      iconBg: "bg-zinc-700/50",
      title: t("suggest_views_dropped", {
        percent: Math.abs(Math.round(viewsChange)),
      }),
      detail: t("suggest_views_dropped_detail"),
      href: `/dashboard/locations/${locationId}/insights?tab=performance`,
      priority: "medium",
    });
  }

  // 4. Post an update (MEDIUM priority)
  let shouldSuggestPost = false;
  let postDetail = t("suggest_create_post_detail_never");
  if (!location.lastPostDate) {
    shouldSuggestPost = true;
  } else {
    const postDays = Math.floor(
      (Date.now() - new Date(location.lastPostDate).getTime()) /
        (1000 * 60 * 60 * 24),
    );
    if (postDays >= 7) {
      shouldSuggestPost = true;
      postDetail = t("suggest_create_post_detail_days", { days: postDays });
    }
  }

  if (shouldSuggestPost) {
    suggestions.push({
      id: "post-update",
      icon: Sparkles,
      iconColor: "text-blue-400",
      iconBg: "bg-blue-500/10",
      title: t("suggest_create_post"),
      detail: postDetail,
      href: `/dashboard/locations/${locationId}/posts`,
      priority: "medium",
    });
  }

  // 5. Ask for reviews — visitors this week (LOW priority)
  if (directions > 0) {
    suggestions.push({
      id: "ask-reviews",
      icon: Sparkles,
      iconColor: "text-purple-400",
      iconBg: "bg-purple-500/10",
      title: t("suggest_ask_reviews"),
      detail: t("suggest_ask_reviews_detail", {
        visitors: formatLocaleNumber(directions, locale),
      }),
      href: `/dashboard/locations/${locationId}/reviews`,
      priority: "low",
    });
  }

  // 6. If no other item applied but profile is NOT complete, suggest completing profile
  if (suggestions.length === 0 && !isProfileComplete) {
    suggestions.push({
      id: "complete-profile",
      icon: CheckCircle2,
      iconColor: "text-amber-400",
      iconBg: "bg-amber-500/10",
      title: t("suggest_complete_profile"),
      detail: t("suggest_complete_profile_detail", {
        score: profileScore.percentage,
      }),
      href: `/dashboard/locations/${locationId}/profile`,
      priority: "medium",
    });
  }

  // Sort by priority
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  suggestions.sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
  );

  return suggestions.slice(0, 4); // Max 4 suggestions
}

// ============================================================================
// Main Component
// ============================================================================

interface SmartSuggestionsProps {
  location: LocationDetail;
  comparison: PeriodComparison | null;
}

export function SmartSuggestions({
  location,
  comparison,
}: SmartSuggestionsProps): React.JSX.Element {
  const t = useTranslations("narrative");
  const locale = useLocale();

  const suggestions = useMemo(
    () => generateSuggestions(location, comparison, t, locale),
    [location, comparison, t, locale],
  );

  return (
    <div className="border border-orange-500 bg-zinc-900/50 rounded-2xl p-5 lg:p-6">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-4 h-4 text-brand" />
        <h3 className="text-white font-semibold text-sm">
          {t("suggested_next")}
        </h3>
      </div>

      {suggestions.length === 0 ? (
        <div className="flex items-center gap-3 p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl">
          <span className="text-emerald-400 text-sm">✓</span>
          <span className="text-zinc-400 text-sm">{t("all_looking_good")}</span>
        </div>
      ) : (
        <div className="space-y-2">
          {suggestions.map((s) => (
            <Link
              key={s.id}
              href={s.href}
              className={cn(
                "group flex items-center gap-3 p-3 rounded-xl border transition-all duration-200",
                s.priority === "high"
                  ? "bg-red-500/5 border-red-500/15 hover:bg-red-500/10"
                  : "bg-zinc-800/30 border-white/5 hover:bg-zinc-800/50 hover:border-white/10",
              )}
            >
              <div
                className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                  s.iconBg,
                )}
              >
                <s.icon className={cn("w-4 h-4", s.iconColor)} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white font-medium">{s.title}</p>
                <p className="text-xs text-zinc-500 truncate">{s.detail}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-400 flex-shrink-0 transition-colors" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
