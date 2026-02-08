"use client";

import { CheckCircle2, Image, PenSquare, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { LocationDetail } from "@/app/data/locations";

// ============================================================================
// Types
// ============================================================================

interface PriorityActionsProps {
  location: LocationDetail;
}

// ============================================================================
// Main Component
// ============================================================================

export function PriorityActions({
  location,
}: PriorityActionsProps): React.JSX.Element {
  const t = useTranslations("overview_page");

  const pendingReviews = location.pendingReviewsCount ?? 0;
  const lastPhoto = location.lastPhotoDate;
  const lastPost = location.lastPostDate;

  const now = new Date();
  const daysSincePhoto = lastPhoto
    ? Math.floor(
        (now.getTime() - new Date(lastPhoto).getTime()) / (1000 * 60 * 60 * 24),
      )
    : null;
  const daysSincePost = lastPost
    ? Math.floor(
        (now.getTime() - new Date(lastPost).getTime()) / (1000 * 60 * 60 * 24),
      )
    : null;

  return (
    <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-5 lg:p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold text-sm">
          {t("priority_actions")}
        </h3>
        <span className="text-zinc-500 text-xs">{t("today")}</span>
      </div>

      <div className="space-y-2.5">
        {/* Reviews status */}
        {pendingReviews === 0 ? (
          <div className="flex items-center gap-3 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
            <div className="w-8 h-8 bg-emerald-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium">
                {t("action_reviews")}
              </p>
              <p className="text-emerald-400 text-xs">
                {t("action_all_caught_up")}
              </p>
            </div>
          </div>
        ) : (
          <Link
            href={`/dashboard/locations/${location.id}/reviews`}
            className="flex items-center gap-3 p-3 bg-red-500/10 border border-red-500/20 rounded-xl hover:bg-red-500/15 transition-colors"
          >
            <div className="w-8 h-8 bg-red-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-red-400 text-xs font-bold">
                {pendingReviews}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium">
                {t("action_reply_reviews")}
              </p>
              <p className="text-zinc-500 text-xs">
                {t("action_pending_count", { count: pendingReviews })}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-600 flex-shrink-0" />
          </Link>
        )}

        {/* Photos freshness */}
        {daysSincePhoto !== null && daysSincePhoto > 14 && (
          <Link
            href={`/dashboard/locations/${location.id}/media`}
            className="flex items-center gap-3 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl hover:bg-amber-500/15 transition-colors"
          >
            <div className="w-8 h-8 bg-amber-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
              <Image className="w-4 h-4 text-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium">
                {t("action_add_photos")}
              </p>
              <p className="text-zinc-500 text-xs">
                {t("action_last_upload", { days: daysSincePhoto })}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-600 flex-shrink-0" />
          </Link>
        )}

        {/* Post suggestion */}
        {(daysSincePost === null || daysSincePost > 7) && (
          <Link
            href={`/dashboard/locations/${location.id}/posts?action=create`}
            className="flex items-center gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl hover:bg-blue-500/15 transition-colors"
          >
            <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
              <PenSquare className="w-4 h-4 text-blue-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium">
                {t("action_create_post")}
              </p>
              <p className="text-zinc-500 text-xs">
                {t("action_boost_visibility")}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-600 flex-shrink-0" />
          </Link>
        )}
      </div>
    </div>
  );
}
