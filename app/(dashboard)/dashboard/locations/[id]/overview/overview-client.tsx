"use client";

import { useMemo, useCallback, useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { OverviewContent } from "./_components/overview-content";
import { OverviewSidebar } from "./_components/overview-sidebar";

import {
  approveReviewDraft,
  rejectReviewDraft,
  updateReviewDraft,
  approveSuggestedPost,
  rejectSuggestedPost,
  regenerateSuggestedPost,
} from "@/app/actions/overview";

import type { LocationDetail } from "@/app/data/locations";
import type {
  DailyBriefData,
  DraftStatus,
  PostStatus,
  OverviewPerformanceData,
} from "@/app/data/overview";
import { isErrorCode } from "@/lib/errors";
import { isDraftAwaitingApproval } from "@/lib/reviews/overview-review-drafts";

// ============================================================================
// Constants & Validators
// ============================================================================

const DRAFT_STATUS_SET = new Set<DraftStatus>([
  "pending",
  "approved",
  "rejected",
  "edited",
]);
const POST_STATUS_SET = new Set<PostStatus>([
  "pending",
  "approved",
  "rejected",
]);

function isValidDraftStatus(s: string): s is DraftStatus {
  return DRAFT_STATUS_SET.has(s as DraftStatus);
}

function isValidPostStatus(s: string): s is PostStatus {
  return POST_STATUS_SET.has(s as PostStatus);
}

interface LocationOverviewClientProps {
  headerSlot: React.ReactNode;
  location: LocationDetail;
  briefData: DailyBriefData | null;
  performanceData: OverviewPerformanceData;
  canUseDailyBrief: boolean;
}

// ============================================================================
// Main Component
// ============================================================================

export function LocationOverviewClient({
  headerSlot,
  location,
  briefData,
  performanceData,
  canUseDailyBrief,
}: LocationOverviewClientProps): React.JSX.Element {
  const t = useTranslations("overview_page");
  const tErrors = useTranslations("errors");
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

  const handleBatchApproveDrafts = useCallback(
    async (ids: string[]): Promise<void> => {
      setOptimisticBriefData({ type: "batch_approve_drafts", ids });
    },
    [setOptimisticBriefData],
  );

  const tPlan = useTranslations("plan");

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
            onClick: () => router.push("/pricing"),
          },
        },
      );
    },
    [tPlan, router],
  );

  const memoizedDrafts = useMemo(
    (): Array<{
      id: string;
      reviewId: string;
      draftReply: string;
      confidence: string;
      status: DraftStatus;
      createdAt: Date;
    }> =>
      optimisticBriefData?.reviewDrafts.map((d) => ({
        id: d.id,
        reviewId: d.reviewId,
        draftReply: d.draftReply,
        confidence: d.confidence ?? "0.5",
        status: isValidDraftStatus(d.status) ? d.status : ("pending" as const),
        createdAt: d.createdAt,
      })) ?? [],
    [optimisticBriefData?.reviewDrafts],
  );

  const memoizedPosts = useMemo(
    (): Array<{
      id: string;
      content: string;
      status: PostStatus;
      scheduledFor: string | null;
      topicType: string | null;
      createdAt: Date;
    }> =>
      optimisticBriefData?.suggestedPosts.map((p) => ({
        id: p.id,
        content: p.content,
        status: isValidPostStatus(p.status) ? p.status : ("pending" as const),
        scheduledFor: p.scheduledFor,
        topicType: p.topicType,
        createdAt: p.createdAt,
      })) ?? [],
    [optimisticBriefData?.suggestedPosts],
  );

  // ============================================================================
  // ActionItems Handlers
  // ============================================================================

  const [, startActionTransition] = useTransition();

  const handleApproveDraft = (draftId: string): void => {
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
            errorMessage !== "" ? errorMessage : t("failed_to_approve"),
          );
          handleRefresh(); // Rollback optimistic update
          return;
        }
        handleRefresh();
      })();
    });
  };

  const handleRejectDraft = (draftId: string): void => {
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
            errorMessage !== "" ? errorMessage : t("failed_to_reject"),
          );
          handleRefresh();
          return;
        }
        handleRefresh();
      })();
    });
  };

  const handleEditDraft = (draftId: string, newReply: string): void => {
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
            errorMessage !== "" ? errorMessage : t("failed_to_update"),
          );
          handleRefresh();
          return;
        }
        handleRefresh();
      })();
    });
  };

  const handleApprovePost = (postId: string): void => {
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
            errorMessage !== "" ? errorMessage : t("failed_to_approve"),
          );
          handleRefresh();
          return;
        }
        handleRefresh();
      })();
    });
  };

  const handleRejectPost = (postId: string): void => {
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
            errorMessage !== "" ? errorMessage : t("failed_to_reject"),
          );
          handleRefresh();
          return;
        }
        handleRefresh();
      })();
    });
  };

  const handleRegeneratePost = (
    postId: string,
    language: "en" | "ar",
  ): void => {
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
              errorMessage !== "" ? errorMessage : t("failed_to_regenerate"),
            );
          }
          return;
        }
        handleRefresh();
      })();
    });
  };

  // ============================================================================
  // Render
  // ============================================================================

  // Always show sidebar: plans without the daily brief see a paywall, others see action items or empty state
  const showSidebar = true;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-1 flex overflow-hidden">
        <OverviewContent
          headerSlot={headerSlot}
          location={location}
          briefData={optimisticBriefData}
          memoizedDrafts={memoizedDrafts}
          memoizedPosts={memoizedPosts}
          performanceData={performanceData}
          canUseDailyBrief={canUseDailyBrief}
          handleRefresh={handleRefresh}
          handleBatchApproveDrafts={handleBatchApproveDrafts}
        />

        {showSidebar && (
          <OverviewSidebar
            briefData={optimisticBriefData}
            canUseDailyBrief={canUseDailyBrief}
            locationId={locationId}
            onRefresh={handleRefresh}
            handleApproveDraft={handleApproveDraft}
            handleRejectDraft={handleRejectDraft}
            handleEditDraft={handleEditDraft}
            handleApprovePost={handleApprovePost}
            handleRejectPost={handleRejectPost}
            handleRegeneratePost={handleRegeneratePost}
          />
        )}
      </div>
    </div>
  );
}
