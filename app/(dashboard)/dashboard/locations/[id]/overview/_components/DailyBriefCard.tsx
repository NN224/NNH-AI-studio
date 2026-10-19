"use client";

import { useMemo, useTransition } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Sparkles, CheckCircle2, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import Link from "next/link";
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
// Free Plan Card
// ============================================================================

function FreePlanCard(): React.JSX.Element {
  const t = useTranslations("daily_brief");

  return (
    <div className="border border-purple-500/20 bg-zinc-950/40 backdrop-blur-xl rounded-2xl p-5 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400 ring-1 ring-purple-500/20">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold text-white">
            {t("free_tier_title")}
          </h3>
          <p className="text-xs text-zinc-400">{t("free_tier_desc")}</p>
        </div>
      </div>
      <Button
        asChild
        size="sm"
        className="bg-purple-600 hover:bg-purple-700 text-white shrink-0"
      >
        <Link href="/pricing" className="flex items-center gap-1.5">
          {t("free_tier_cta")}
          <ArrowRight className="size-3.5" />
        </Link>
      </Button>
    </div>
  );
}

// ============================================================================
// Types
// ============================================================================

interface DailyBriefCardProps {
  userName: string;
  locationId: string;
  canUseDailyBrief: boolean;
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
  const prefersReducedMotion = useReducedMotion();
  const shouldReduceMotion = prefersReducedMotion === true;

  const [isApprovingAll, startApprovingAllTransition] = useTransition();

  const pendingDrafts = useMemo(
    () => drafts.filter((d) => isDraftAwaitingApproval(d.status)),
    [drafts],
  );

  const pendingPosts = useMemo(
    () => posts.filter((p) => p.status === "pending"),
    [posts],
  );

  // Free plan card
  if (!canUseDailyBrief) {
    return <FreePlanCard />;
  }

  // All caught up: single compact muted line
  if (pendingDrafts.length === 0 && pendingPosts.length === 0) {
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl shadow-xl relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-brand/5 to-orange-500/5 pointer-events-none" />

      {/* Header */}
      <div className="p-5 sm:p-6 pb-4 relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <motion.div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-orange-600 shadow-md shadow-brand/20"
            animate={
              shouldReduceMotion
                ? {}
                : {
                    boxShadow: [
                      "0 0 0 0 rgba(249, 115, 22, 0.4)",
                      "0 0 0 8px rgba(249, 115, 22, 0)",
                    ],
                  }
            }
            transition={
              shouldReduceMotion
                ? {}
                : {
                    duration: 2.5,
                    repeat: Infinity,
                    repeatType: "loop",
                  }
            }
          >
            <Sparkles className="h-5 w-5 text-white" />
          </motion.div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              {greeting}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              {t("prepared_tasks")}
            </p>
          </div>
        </div>

        {/* Batch Approve button for 2+ drafts */}
        {pendingDrafts.length >= 2 && (
          <Button
            size="sm"
            onClick={handleApproveAll}
            disabled={isApprovingAll}
            aria-label={`${t("approve_all")} ${pendingDrafts.length} ${t("replies_ready")}`}
            className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-md shadow-green-900/20 shrink-0"
          >
            {isApprovingAll ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t("approving")}
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                {t("approve_all")} ({pendingDrafts.length})
              </>
            )}
          </Button>
        )}
      </div>

      {/* Content Sections */}
      <div className="p-5 sm:p-6 pt-2 space-y-6 relative z-10">
        {/* Pending Review Drafts */}
        {pendingDrafts.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-zinc-300 flex items-center gap-2">
              <span>📬</span>
              {pendingDrafts.length} {t("replies_ready")}
            </h3>
            <div className="grid gap-3">
              {pendingDrafts.map((draft) => (
                <ReviewDraftCard
                  key={`${draft.id}-${draft.status}`}
                  draft={draft}
                  onApprove={onApproveDraft}
                  onReject={onRejectDraft}
                  onEdit={onEditDraft}
                />
              ))}
            </div>
          </div>
        )}

        {/* Pending Suggested Posts */}
        {pendingPosts.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-zinc-300 flex items-center gap-2">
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
                  onRegenerate={onRegeneratePost}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
