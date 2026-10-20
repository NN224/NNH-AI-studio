"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ReplyDialogMode } from "../_types";

const DynamicAIReplyDialog = dynamic(
  () =>
    import("@/components/reviews/ai-reply-dialog").then(
      (mod) => mod.AIReplyDialog,
    ),
  { ssr: false },
);

const DynamicTemplateManagerDialog = dynamic(
  () =>
    import("@/components/reviews/template-manager-dialog").then(
      (mod) => mod.TemplateManagerDialog,
    ),
  { ssr: false },
);

const DynamicGetReviewLinkDialog = dynamic(
  () =>
    import("@/components/reviews/get-review-link-dialog").then(
      (mod) => mod.GetReviewLinkDialog,
    ),
  { ssr: false },
);

const DynamicAutoReplySettingsPanel = dynamic(
  () =>
    import("@/components/reviews/auto-reply-settings").then(
      (mod) => mod.AutoReplySettingsPanel,
    ),
  { ssr: false },
);

interface ReviewsDialogsProps {
  locationId: string;
  locationName: string;
  placeId?: string | null;
  mapsUri?: string | null;
  logoUrl?: string | null;
  selectedReview: {
    id: string;
    locationId: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  } | null;
  existingReply: string | null;
  replyDialogInitialMode: ReplyDialogMode;
  aiReplyDialogOpen: boolean;
  onAiReplyDialogOpenChange: (open: boolean) => void;
  onReplySuccess: () => void;
  templateManagerOpen: boolean;
  onTemplateManagerOpenChange: (open: boolean) => void;
  reviewLinkDialogOpen: boolean;
  onReviewLinkDialogOpenChange: (open: boolean) => void;
  autoReplyModalOpen: boolean;
  onAutoReplyModalOpenChange: (open: boolean) => void;
  initialAutoReplyPreferences?: {
    autonomousEnabled: boolean;
    autoReplyPositive: boolean;
    autoReplyNegative: boolean;
  } | null;
}

export function ReviewsDialogs({
  locationId,
  locationName,
  placeId,
  mapsUri,
  logoUrl,
  selectedReview,
  existingReply,
  replyDialogInitialMode,
  aiReplyDialogOpen,
  onAiReplyDialogOpenChange,
  onReplySuccess,
  templateManagerOpen,
  onTemplateManagerOpenChange,
  reviewLinkDialogOpen,
  onReviewLinkDialogOpenChange,
  autoReplyModalOpen,
  onAutoReplyModalOpenChange,
  initialAutoReplyPreferences,
}: ReviewsDialogsProps): React.JSX.Element {
  const t = useTranslations("reviews_page");

  return (
    <>
      {/* AI Reply Dialog */}
      {selectedReview && aiReplyDialogOpen && (
        <DynamicAIReplyDialog
          open={aiReplyDialogOpen}
          onOpenChange={onAiReplyDialogOpenChange}
          review={selectedReview}
          locationName={locationName}
          locationId={locationId}
          existingReply={existingReply}
          initialComposerMode={replyDialogInitialMode}
          onSuccess={onReplySuccess}
          onManageTemplates={() => onTemplateManagerOpenChange(true)}
        />
      )}

      {/* Template Manager Dialog */}
      {templateManagerOpen && (
        <DynamicTemplateManagerDialog
          open={templateManagerOpen}
          onOpenChange={onTemplateManagerOpenChange}
          locationId={locationId}
        />
      )}

      {/* Get Review Link Dialog */}
      {reviewLinkDialogOpen && (
        <DynamicGetReviewLinkDialog
          open={reviewLinkDialogOpen}
          onOpenChange={onReviewLinkDialogOpenChange}
          locationName={locationName}
          placeId={placeId}
          mapsUri={mapsUri}
          logoUrl={logoUrl}
        />
      )}

      {/* Auto-reply Settings Modal */}
      {autoReplyModalOpen && (
        <Dialog
          open={autoReplyModalOpen}
          onOpenChange={onAutoReplyModalOpenChange}
        >
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-zinc-950 border-border text-white">
            <DialogHeader>
              <DialogTitle className="text-white">
                {t("auto_reply_dialog_title")}
              </DialogTitle>
            </DialogHeader>
            <DynamicAutoReplySettingsPanel
              locationId={locationId}
              initialPreferences={initialAutoReplyPreferences}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
