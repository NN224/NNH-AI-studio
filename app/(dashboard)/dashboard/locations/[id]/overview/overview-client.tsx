"use client";

import { goToPublicPage } from "@/lib/i18n/navigate";
import { useCallback, useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { OverviewContent } from "./_components/overview-content";

import {
  approveReviewDraft,
  rejectReviewDraft,
  updateReviewDraft,
  approveSuggestedPost,
  rejectSuggestedPost,
  regenerateSuggestedPost,
  approveReviewDraftsBatch,
} from "@/app/actions/overview";

import type { LocationDetail } from "@/app/data/locations";
import type {
  DailyBriefData,
  DraftStatus,
  OverviewPerformanceData,
} from "@/app/data/overview";
import type { Priority } from "@/lib/audit/priorities";
import { isErrorCode } from "@/lib/errors";
import { isDraftAwaitingApproval } from "@/lib/reviews/overview-review-drafts";

// ============================================================================
// Types
// ============================================================================

export type BriefMode = "daily" | "weekly" | "none";

interface LocationOverviewClientProps {
  location: LocationDetail;
  briefData: DailyBriefData | null;
  performanceData: OverviewPerformanceData;
  canUseDailyBrief: boolean;
  briefMode?: BriefMode;
  remainingReplies?: number;
  replyQuota?: number;
  nextBriefAt?: string;
  priorities: Priority[];
  reviewUrl: string | null;
  auditIssueCount: number;
}

// ============================================================================
// Main Component
// ============================================================================

export function LocationOverviewClient({
  location,
  briefData,
  performanceData,
  canUseDailyBrief,
  briefMode,
  remainingReplies,
  replyQuota,
  nextBriefAt,
  priorities,
  reviewUrl,
  auditIssueCount,
}: LocationOverviewClientProps): React.JSX.Element {
  const t = useTranslations("overview_page");
  const tErrors = useTranslations("errors");
  const tPlan = useTranslations("plan");
  const router = useRouter();
  const locationId = location.id;

  // Optimistic UI for drafts and posts
  const [optimisticBriefData, setOptimisticBriefData] = useOptimistic(
    briefData,
    (
      state,
      action:
        | {
            type: "approve" | "reject" | "edit";
            id: string;
            itemType: "draft" | "post";
            data?: { draftReply: string };
          }
        | {
            type: "batch_approve_drafts";
            ids: string[];
          },
    ) => {
      if (!state) return state;

      if (action.type === "batch_approve_drafts") {
        const approvedCount = action.ids.length;
        return {
          ...state,
          quickStats: {
            ...state.quickStats,
            pendingReplies: Math.max(
              0,
              state.quickStats.pendingReplies - approvedCount,
            ),
          },
          reviewDrafts: state.reviewDrafts.map((d) =>
            action.ids.includes(d.id)
              ? { ...d, status: "approved" as const }
              : d,
          ),
        };
      }

      if (action.itemType === "draft") {
        const currentStatus = state.reviewDrafts.find(
          (d) => d.id === action.id,
        )?.status;
        const isAwaitingApproval =
          currentStatus !== undefined && isDraftAwaitingApproval(currentStatus);
        const shouldReducePendingReplies =
          action.type === "approve" && isAwaitingApproval;

        return {
          ...state,
          quickStats: {
            ...state.quickStats,
            pendingReplies: shouldReducePendingReplies
              ? Math.max(0, state.quickStats.pendingReplies - 1)
              : state.quickStats.pendingReplies,
          },
          reviewDrafts: state.reviewDrafts.map((d) =>
            d.id === action.id
              ? {
                  ...d,
                  status: ((): DraftStatus => {
                    if (action.type === "approve") return "approved" as const;
                    if (action.type === "reject") return "rejected" as const;
                    return "edited" as const;
                  })(),
                  draftReply: action.data?.draftReply ?? d.draftReply,
                }
              : d,
          ),
        };
      } else {
        return {
          ...state,
          suggestedPosts: state.suggestedPosts.map((p) =>
            p.id === action.id
              ? {
                  ...p,
                  status:
                    action.type === "approve"
                      ? ("approved" as const)
                      : ("rejected" as const),
                }
              : p,
          ),
        };
      }
    },
  );

  const handleRefresh = useCallback((): void => {
    router.refresh();
  }, [router]);

  const getErrorMessage = useCallback(
    (error?: string | null): string => {
      if (error === null || error === undefined || error === "") return "";
      return isErrorCode(error) ? tErrors(error) : error;
    },
    [tErrors],
  );

  const showPlanErrorToast = useCallback(
    (result: { code?: string; used?: number; limit?: number }): void => {
      const isQuota = result.code === "QUOTA_EXCEEDED";
      toast.error(
        isQuota
          ? tPlan("quota_exceeded_title")
          : tPlan("upgrade_required_title"),
        {
          description: isQuota
            ? tPlan("quota_exceeded_desc", {
                used: result.used ?? 0,
                limit: result.limit ?? 0,
              })
            : tPlan("upgrade_required_desc"),
          action: {
            label: tPlan("upgrade_cta"),
            onClick: () => goToPublicPage("/pricing"),
          },
        },
      );
    },
    [tPlan],
  );

  // ============================================================================
  // Action Handlers
  // ============================================================================

  const [, startActionTransition] = useTransition();

  const handleApproveDraft = useCallback(
    (draftId: string): void => {
      startActionTransition(() => {
        void (async (): Promise<void> => {
          setOptimisticBriefData({
            type: "approve",
            id: draftId,
            itemType: "draft",
          });
          const result = await approveReviewDraft({ draftId });
          if (!result.success) {
            const errorMessage = getErrorMessage(result.error);
            toast.error(
              errorMessage !== "" ? errorMessage : t("failed_approve_draft"),
            );
            handleRefresh();
            return;
          }
          toast.success(t("draft_approved"));
          handleRefresh();
        })();
      });
    },
    [getErrorMessage, handleRefresh, setOptimisticBriefData, t],
  );

  const handleRejectDraft = useCallback(
    (draftId: string): void => {
      startActionTransition(() => {
        void (async (): Promise<void> => {
          setOptimisticBriefData({
            type: "reject",
            id: draftId,
            itemType: "draft",
          });
          const result = await rejectReviewDraft({ draftId });
          if (!result.success) {
            const errorMessage = getErrorMessage(result.error);
            toast.error(
              errorMessage !== "" ? errorMessage : t("failed_reject_draft"),
            );
            handleRefresh();
            return;
          }
          toast.success(t("draft_rejected"));
          handleRefresh();
        })();
      });
    },
    [getErrorMessage, handleRefresh, setOptimisticBriefData, t],
  );

  const handleEditDraft = useCallback(
    (draftId: string, newReply: string): void => {
      startActionTransition(() => {
        void (async (): Promise<void> => {
          setOptimisticBriefData({
            type: "edit",
            id: draftId,
            itemType: "draft",
            data: { draftReply: newReply },
          });
          const result = await updateReviewDraft({
            draftId,
            draftReply: newReply,
          });
          if (!result.success) {
            const errorMessage = getErrorMessage(result.error);
            toast.error(
              errorMessage !== "" ? errorMessage : t("failed_update_draft"),
            );
            handleRefresh();
            return;
          }
          toast.success(t("draft_updated"));
          handleRefresh();
        })();
      });
    },
    [getErrorMessage, handleRefresh, setOptimisticBriefData, t],
  );

  const handleApprovePost = useCallback(
    (postId: string): void => {
      startActionTransition(() => {
        void (async (): Promise<void> => {
          setOptimisticBriefData({
            type: "approve",
            id: postId,
            itemType: "post",
          });
          const result = await approveSuggestedPost({ postId });
          if (!result.success) {
            const errorMessage = getErrorMessage(result.error);
            toast.error(
              errorMessage !== "" ? errorMessage : t("failed_approve_post"),
            );
            handleRefresh();
            return;
          }
          toast.success(t("post_approved"));
          handleRefresh();
        })();
      });
    },
    [getErrorMessage, handleRefresh, setOptimisticBriefData, t],
  );

  const handleRejectPost = useCallback(
    (postId: string): void => {
      startActionTransition(() => {
        void (async (): Promise<void> => {
          setOptimisticBriefData({
            type: "reject",
            id: postId,
            itemType: "post",
          });
          const result = await rejectSuggestedPost({ postId });
          if (!result.success) {
            const errorMessage = getErrorMessage(result.error);
            toast.error(
              errorMessage !== "" ? errorMessage : t("failed_reject_post"),
            );
            handleRefresh();
            return;
          }
          toast.success(t("post_rejected"));
          handleRefresh();
        })();
      });
    },
    [getErrorMessage, handleRefresh, setOptimisticBriefData, t],
  );

  const handleRegeneratePost = useCallback(
    (postId: string, language: "en" | "ar"): void => {
      startActionTransition(() => {
        void (async (): Promise<void> => {
          const result = await regenerateSuggestedPost({ postId, language });
          if (!result.success) {
            if (
              result.code === "UPGRADE_REQUIRED" ||
              result.code === "QUOTA_EXCEEDED"
            ) {
              showPlanErrorToast(result);
            } else {
              const errorMessage = getErrorMessage(result.error);
              toast.error(
                errorMessage !== ""
                  ? errorMessage
                  : t("failed_regenerate_post"),
              );
            }
            return;
          }
          handleRefresh();
        })();
      });
    },
    [getErrorMessage, handleRefresh, showPlanErrorToast, t],
  );

  const handleBatchApproveDrafts = useCallback(
    async (ids: string[]): Promise<void> => {
      setOptimisticBriefData({ type: "batch_approve_drafts", ids });
      const result = await approveReviewDraftsBatch({
        locationId,
        draftIds: ids,
      });
      if (!result.success) {
        const errorMessage = getErrorMessage(result.error);
        toast.error(
          errorMessage !== "" ? errorMessage : t("failed_approve_draft"),
        );
        handleRefresh();
        return;
      }
      toast.success(t("drafts_approved", { count: ids.length }));
      handleRefresh();
    },
    [locationId, setOptimisticBriefData, getErrorMessage, t, handleRefresh],
  );

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-1 flex overflow-hidden">
        <OverviewContent
          location={location}
          briefData={optimisticBriefData}
          performanceData={performanceData}
          canUseDailyBrief={canUseDailyBrief}
          briefMode={briefMode}
          remainingReplies={remainingReplies}
          replyQuota={replyQuota}
          nextBriefAt={nextBriefAt}
          priorities={priorities}
          reviewUrl={reviewUrl}
          auditIssueCount={auditIssueCount}
          handleRefresh={handleRefresh}
          handleBatchApproveDrafts={handleBatchApproveDrafts}
          handleApproveDraft={handleApproveDraft}
          handleRejectDraft={handleRejectDraft}
          handleEditDraft={handleEditDraft}
          handleApprovePost={handleApprovePost}
          handleRejectPost={handleRejectPost}
          handleRegeneratePost={handleRegeneratePost}
        />
      </div>
    </div>
  );
}
