"use client";

import type React from "react";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { replyLanguageFor } from "@/lib/reviews/starter-templates";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { StarterTemplatesSection } from "../template-selector/starter-templates-section";
import { TemplateSelector } from "../template-selector/template-selector";
import { useReplyComposer, type ComposerMode } from "./use-reply-composer";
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
  /** Text to start the editor with when there is no existing reply. */
  initialReplyText?: string | null;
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
  initialReplyText,
  onSuccess,
  onManageTemplates,
}: AIReplyDialogProps): React.JSX.Element {
  const t = useTranslations("review_templates");
  const locale = useLocale();
  const [templatesVersion, setTemplatesVersion] = useState(0);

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
    initialReplyText,
    onSuccess,
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto bg-ui-2 border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-warning" />
            {isEditing ? t("edit_reply_title") : t("reply_workbench_title")}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? t("edit_reply_desc") : t("reply_workbench_desc")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-4">
          <ReviewContextCard review={review} locationName={locationName} />

          <StarterTemplatesSection
            locationId={locationId}
            rating={review.starRating}
            reviewerName={review.reviewerName}
            businessName={locationName}
            hasComment={(review.comment ?? "").trim() !== ""}
            language={replyLanguageFor(review.comment, locale)}
            selectedTemplateId={appliedTemplateId}
            disabled={isGenerating || isSubmitting}
            showCreateLink={false}
            onApply={(starter, content) =>
              handleTemplateSelect({
                template: { id: starter.id, name: t("starter_title") },
                content,
              })
            }
            onCreate={onManageTemplates}
            onSaved={() => setTemplatesVersion((v) => v + 1)}
          />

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
              "rounded-lg transition-all",
              composerMode === "template" && "ring-1 ring-ring",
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
              reloadKey={templatesVersion}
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
