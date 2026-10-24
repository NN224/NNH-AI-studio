"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { publishReplyDraftsAction } from "@/app/actions/reviews";
import type { SelectedReview } from "@/lib/types/reviews";
import { logError } from "@/lib/logger";

interface BatchPublishDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationId: string;
  selectedDraftReviews: SelectedReview[];
  isBatchPublishing: boolean;
  setIsBatchPublishing: (publishing: boolean) => void;
  onPublishComplete: (publishedReviewIds: string[]) => void;
}

export function BatchPublishDialog({
  open,
  onOpenChange,
  locationId,
  selectedDraftReviews,
  isBatchPublishing,
  setIsBatchPublishing,
  onPublishComplete,
}: BatchPublishDialogProps): React.JSX.Element {
  const t = useTranslations("reviews_page");
  const router = useRouter();

  const handleBatchPublish = async (): Promise<void> => {
    if (selectedDraftReviews.length === 0) {
      toast.error(t("no_drafts_selected"));
      onOpenChange(false);
      return;
    }

    const draftIds = selectedDraftReviews.map((r) => r.id);
    setIsBatchPublishing(true);

    try {
      const result = await publishReplyDraftsAction({
        locationId,
        reviewIds: draftIds,
      });

      if (result.success === true && result.data) {
        const { published, failed, reconnect } = result.data;

        if (reconnect) {
          toast.error(t("google_reconnect_toast"), {
            action: {
              label: t("google_reconnect_link"),
              onClick: () => router.push("/dashboard/settings?tab=connected"),
            },
          });
        }

        if (published > 0) {
          toast.success(t("publish_summary_success", { count: published }));
        }

        if (failed && failed.length > 0) {
          toast.error(t("publish_summary_failed", { count: failed.length }));
        }

        const failedIds = new Set((failed ?? []).map((f) => f.reviewId));
        const publishedIds = draftIds.filter((id) => !failedIds.has(id));
        onPublishComplete(publishedIds);
        onOpenChange(false);
      } else {
        const errorMsg =
          result.error ||
          t("publish_summary_failed", { count: draftIds.length });
        toast.error(errorMsg);
      }
    } catch (err) {
      logError("Batch publish error:", err);
      toast.error(t("publish_summary_failed", { count: draftIds.length }));
    } finally {
      setIsBatchPublishing(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isBatchPublishing) {
          onOpenChange(nextOpen);
        }
      }}
    >
      <DialogContent className="sm:max-w-[480px] bg-ui-1 border-border text-ui-12">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-ui-12">
            {t("publish_drafts_dialog_title")}
          </DialogTitle>
          <DialogDescription className="text-ui-7 text-sm mt-1">
            {t("publish_drafts_dialog_desc", {
              count: selectedDraftReviews.length,
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="py-3 space-y-3">
          <Alert className="border-warning-border/30 bg-warning-bg/10 text-warning">
            <AlertCircle className="h-4 w-4 text-warning shrink-0" />
            <AlertDescription className="text-xs text-warning">
              {t("publish_drafts_public_warning")}
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isBatchPublishing}
            className="text-ui-7 hover:text-ui-12"
          >
            {t("cancel")}
          </Button>
          <Button
            onClick={() => void handleBatchPublish()}
            disabled={isBatchPublishing || selectedDraftReviews.length === 0}
            className="bg-success-bg hover:bg-success-bg/90 text-ui-12 gap-1.5"
          >
            {isBatchPublishing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {t("publishing_drafts_progress", {
                    current: 1,
                    total: selectedDraftReviews.length,
                  })}
                </span>
              </>
            ) : (
              <span>{t("publish_drafts_confirm_btn")}</span>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
