"use client";

import type React from "react";
import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { TemplateSelector } from "../template-selector/template-selector";
import {
  useReplyComposer,
  type ComposerMode,
} from "./use-reply-composer";
import { ReviewContextCard } from "./review-context-card";
import { ReplyPathCards } from "./reply-path-cards";
import { AppliedTemplateNotice } from "./applied-template-notice";
import { ReplyEditor } from "./reply-editor";
import { GenerateErrorAlert } from "./generate-error-alert";
import { GeneratingIndicator } from "./generating-indicator";
import { ReplyDialogFooter } from "./reply-dialog-footer";

interface AIReplyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  review: {
    id: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  };
  locationName: string;
  locationId: string;
  existingReply?: string | null;
  initialComposerMode?: ComposerMode;
  onSuccess?: () => void;
  onManageTemplates: () => void;
}

export function AIReplyDialog({
  open,
  onOpenChange,
  review,
  locationName,
  locationId,
  existingReply,
  initialComposerMode,
  onSuccess,
  onManageTemplates,
}: AIReplyDialogProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  const {
    replyText,
    setReplyText,
    hasGenerated,
    usedTemplate,
    composerMode,
    appliedTemplateName,
    appliedTemplateId,
    isEditing,
    isGenerating,
    generateError,
    isSubmitting,
    replyTextareaRef,
    templatePanelRef,
    handleTemplateSelect,
    handleOpenChange,
    handleGenerateAI,
    handleSubmit,
    handleRegenerate,
    focusManualEditor,
    focusTemplateWorkflow,
  } = useReplyComposer({
    open,
    onOpenChange,
    review,
    locationName,
    locationId,
    existingReply,
    initialComposerMode,
    onSuccess,
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto bg-ui-2 border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" />
            {isEditing ? t("edit_reply_title") : t("reply_workbench_title")}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? t("edit_reply_desc") : t("reply_workbench_desc")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-4">
          <ReviewContextCard review={review} locationName={locationName} />

          <ReplyPathCards
            composerMode={composerMode}
            hasGenerated={hasGenerated}
            isGenerating={isGenerating}
            isSubmitting={isSubmitting}
            onTemplate={() => focusTemplateWorkflow()}
            onAI={() =>
              void (hasGenerated ? handleRegenerate() : handleGenerateAI())
            }
            onManual={() => focusManualEditor()}
          />

          <div
            ref={templatePanelRef}
            className={cn(
              "rounded-2xl transition-all",
              composerMode === "template" && "ring-1 ring-brand-500/40",
            )}
          >
            <TemplateSelector
              locationId={locationId}
              rating={review.starRating}
              reviewerName={review.reviewerName}
              businessName={locationName}
              reviewSnippet={review.comment ?? undefined}
              onSelectTemplate={handleTemplateSelect}
              onManageTemplates={onManageTemplates}
              disabled={isGenerating || isSubmitting}
              enabled={open}
              selectedTemplateId={appliedTemplateId}
            />
          </div>

          <AppliedTemplateNotice
            hasGenerated={hasGenerated}
            usedTemplate={usedTemplate}
            appliedTemplateName={appliedTemplateName}
          />

          <ReplyEditor
            replyText={replyText}
            onReplyTextChange={setReplyText}
            hasGenerated={hasGenerated}
            disabled={isGenerating || isSubmitting}
            textareaRef={replyTextareaRef}
          />

          {(generateError ?? "") !== "" && (
            <GenerateErrorAlert
              error={generateError ?? ""}
              onRetry={() => void handleGenerateAI()}
              isGenerating={isGenerating}
            />
          )}

          {isGenerating && <GeneratingIndicator />}
        </div>

        <ReplyDialogFooter
          isEditing={isEditing}
          isSubmitting={isSubmitting}
          isGenerating={isGenerating}
          replyText={replyText}
          onCancel={() => void handleOpenChange(false)}
          onSubmit={() => void handleSubmit()}
        />
      </DialogContent>
    </Dialog>
  );
}
