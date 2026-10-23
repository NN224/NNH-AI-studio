"use client";

import { useCallback, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { goToPublicPage } from "@/lib/i18n/navigate";

import {
  approveReviewDraft,
  rejectReviewDraft,
  updateReviewDraft,
  approveSuggestedPost,
  rejectSuggestedPost,
  regenerateSuggestedPost,
  approveReviewDraftsBatch,
} from "@/app/actions/overview";

import { isErrorCode } from "@/lib/errors";
import type { OptimisticBriefAction } from "./use-optimistic-brief-data";

export function useOverviewActions(
  locationId: string,
  setOptimisticBriefData: (action: OptimisticBriefAction) => void,
) {
  const t = useTranslations("overview_page");
  const tErrors = useTranslations("errors");
  const tPlan = useTranslations("plan");
  const router = useRouter();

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

  return {
    handleRefresh,
    handleApproveDraft,
    handleRejectDraft,
    handleEditDraft,
    handleApprovePost,
    handleRejectPost,
    handleRegeneratePost,
    handleBatchApproveDrafts,
  };
}
