"use client";

import { useMemo, useTransition } from "react";
import { motion } from "framer-motion";
import { Sparkles, CheckCircle2, Loader2, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useLocale, useTranslations } from "next-intl";
import type { ReviewDraftData, SuggestedPostData } from "@/app/data/overview";
import { isDraftAwaitingApproval } from "@/lib/reviews/overview-review-drafts";
import {
  ReviewDraftCard,
  type DraftActionHandler,
  type DraftEditHandler,
} from "./ReviewDraftCard";
import {
  SuggestedPostCard,
  type PostActionHandler,
  type PostRegenerateHandler,
} from "./SuggestedPostCard";
import { FreePlanCard } from "./free-plan-card";
import {
  MoreReviewsWaiting,
  RepliesExhaustedNotice,
  WeeklyWhatYouGet,
} from "./weekly-notices";

// ============================================================================
// Helpers
// ============================================================================

function getGreetingKey(): "good_morning" | "good_afternoon" | "good_evening" {
  const hour = new Date().getHours();
  if (hour < 12) return "good_morning";
  if (hour < 18) return "good_afternoon";
  return "good_evening";
}

// ============================================================================
// Types
// ============================================================================

type BriefMode = "daily" | "weekly" | "none";

interface DailyBriefCardProps {
  userName: string;
  locationId: string;
  canUseDailyBrief: boolean;
  briefMode?: BriefMode;
  pendingReviewsCount?: number;
  remainingReplies?: number;
  replyQuota?: number;
  nextBriefAt?: string;
  drafts: ReviewDraftData[];
  posts: SuggestedPostData[];
  onRefresh?: () => void;
  onBatchApprove?: (ids: string[]) => void | Promise<void>;
  onApproveDraft?: DraftActionHandler;
  onRejectDraft?: DraftActionHandler;
  onEditDraft?: DraftEditHandler;
  onApprovePost?: PostActionHandler;
  onRejectPost?: PostActionHandler;
  onRegeneratePost?: PostRegenerateHandler;
}

// ============================================================================
// Main Component
// ============================================================================

export function DailyBriefCard({
  userName,
  locationId,
  canUseDailyBrief,
  briefMode,
  pendingReviewsCount = 0,
  remainingReplies,
  replyQuota,
  nextBriefAt,
  drafts,
  posts,
  onBatchApprove,
  onApproveDraft,
  onRejectDraft,
  onEditDraft,
  onApprovePost,
  onRejectPost,
  onRegeneratePost,
}: DailyBriefCardProps): React.JSX.Element {
  const t = useTranslations("daily_brief");
  const locale = useLocale();

  const [isApprovingAll, startApprovingAllTransition] = useTransition();

  const effectiveMode: BriefMode =
    briefMode ?? (canUseDailyBrief ? "daily" : "none");
  const isWeekly = effectiveMode === "weekly";

  const formattedNextDate = useMemo(() => {
    if (!nextBriefAt) return "";
    try {
      return new Intl.DateTimeFormat(locale, {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: "Asia/Dubai",
      }).format(new Date(nextBriefAt));
    } catch {
      return nextBriefAt;
    }
  }, [nextBriefAt, locale]);

  const pendingDrafts = useMemo(
    () => drafts.filter((d) => isDraftAwaitingApproval(d.status)),
    [drafts],
  );

  const pendingPosts = useMemo(
    () => posts.filter((p) => p.status === "pending"),
    [posts],
  );

  // None mode: keep small Pro card
  if (effectiveMode === "none") {
    return <FreePlanCard />;
  }

  // Daily mode caught up: single compact muted line
  if (!isWeekly && pendingDrafts.length === 0 && pendingPosts.length === 0) {
    return (
      <p className="text-xs text-muted-foreground py-1 px-1" aria-live="polite">
        {t("all_caught_up_today")}
      </p>
    );
  }

  const handleApproveAll = (): void => {
    if (pendingDrafts.length < 2 || onBatchApprove === undefined) return;
    const draftIds = pendingDrafts.map((d) => d.id);
    startApprovingAllTransition(async () => {
      await onBatchApprove(draftIds);
    });
  };

  const greeting = t("greeting_with_name", {
    greeting: t(getGreetingKey()),
    name: userName,
  });

  const hasNoDraftsOrPosts = drafts.length === 0 && posts.length === 0;
  const isRepliesExhausted = isWeekly && (remainingReplies ?? 0) <= 0;
  const moreReviewsCount = pendingReviewsCount - pendingDrafts.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card size="compact" className="overflow-hidden p-0">
        {/* Header */}
        <div className="p-5 sm:p-6 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ui-3 text-ui-9">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              {isWeekly ? (
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-ui-12">
                    {t("weekly_brief_title")}
                  </h2>
                  <Badge variant="outline">{t("free_badge")}</Badge>
                </div>
              ) : (
                <h2 className="text-lg sm:text-xl font-bold text-ui-12">
                  {greeting}
                </h2>
              )}
              <p className="text-xs sm:text-sm text-ui-7">
                {isWeekly ? t("weekly_brief_subtitle") : t("prepared_tasks")}
              </p>
            </div>
          </div>

          {/* Batch Approve button for 2+ drafts (only if not quota-blocked) */}
          {pendingDrafts.length >= 2 && (!isWeekly || !isRepliesExhausted) && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleApproveAll}
              disabled={isApprovingAll}
              aria-label={`${t("approve_all")} ${pendingDrafts.length} ${t("replies_ready")}`}
              className="shrink-0 tabular-nums"
            >
              {isApprovingAll ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t("approving")}
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  {t("approve_all")} ({pendingDrafts.length})
                </>
              )}
            </Button>
          )}
        </div>

        {/* Weekly Info Bar (always visible in weekly mode) */}
        {isWeekly && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 sm:px-6 py-2.5 bg-ui-2/60 border-y border-ui-12/5 text-xs text-ui-7">
            {formattedNextDate !== "" && (
              <div className="flex items-center gap-1.5">
                <Calendar className="size-3.5 text-ui-6 shrink-0" />
                <span>{t("next_free_brief", { date: formattedNextDate })}</span>
              </div>
            )}
            {formattedNextDate !== "" && (
              <span className="text-muted-foreground hidden sm:inline">•</span>
            )}
            <div className="flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-ui-6 shrink-0" />
              <span className="tabular-nums">
                {t("replies_left_this_month", {
                  remaining: remainingReplies ?? 0,
                  quota: replyQuota ?? 15,
                })}
              </span>
            </div>
          </div>
        )}

        {/* Content Sections */}
        <div className="p-5 sm:p-6 pt-3 space-y-6">
          {/* Weekly mode with no drafts and no posts yet */}
          {isWeekly && hasNoDraftsOrPosts && <WeeklyWhatYouGet />}

          {/* Weekly mode all caught up (brief existed and items were approved/rejected) */}
          {isWeekly &&
            !hasNoDraftsOrPosts &&
            pendingDrafts.length === 0 &&
            pendingPosts.length === 0 && (
              <p
                className="text-xs text-muted-foreground py-1 px-1"
                aria-live="polite"
              >
                {t("all_caught_up_today")}
              </p>
            )}

          {/* Pending Review Drafts */}
          {pendingDrafts.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-ui-8 flex items-center gap-2">
                <span>📬</span>
                {pendingDrafts.length} {t("replies_ready")}
              </h3>

              {/* If remaining replies is 0: replace drafts area */}
              {isRepliesExhausted ? (
                <RepliesExhaustedNotice quota={replyQuota ?? 15} />
              ) : (
                <>
                  <div className="grid gap-3">
                    {pendingDrafts.map((draft) => (
                      <ReviewDraftCard
                        key={`${draft.id}-${draft.status}`}
                        draft={draft}
                        onApprove={onApproveDraft}
                        onReject={onRejectDraft}
                        onEdit={onEditDraft}
                        canLearnFromEdits={!isWeekly}
                      />
                    ))}
                  </div>

                  {/* Highlighted line when more unreplied reviews exist than drafts shown */}
                  {isWeekly && moreReviewsCount > 0 && (
                    <MoreReviewsWaiting count={moreReviewsCount} />
                  )}
                </>
              )}
            </div>
          )}

          {/* Pending Suggested Posts */}
          {pendingPosts.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-ui-8 flex items-center gap-2">
                <span>📝</span>
                {pendingPosts.length}{" "}
                {pendingPosts.length === 1
                  ? t("suggested_post")
                  : t("suggested_posts")}
              </h3>
              <div className="grid gap-3">
                {pendingPosts.map((post) => (
                  <SuggestedPostCard
                    key={post.id}
                    post={post}
                    locationId={locationId}
                    onApprove={onApprovePost}
                    onReject={onRejectPost}
                    onRegenerate={isWeekly ? undefined : onRegeneratePost}
                    canRegenerate={!isWeekly}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>
    </motion.div>
  );
}
