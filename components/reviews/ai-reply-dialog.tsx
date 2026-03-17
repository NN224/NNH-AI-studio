"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sparkles, Send, RefreshCw, X, PenLine, FileText } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { StarRating } from "@/components/ui/star-rating";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { generateAIResponse } from "@/app/actions/ai-reply";
import { postReply } from "@/app/actions/reviews";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  TemplateSelector,
  type TemplateSelectionResult,
} from "./template-selector";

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

type ComposerMode = "template" | "ai" | "manual";

function getInitialComposerMode(
  existingReply: string | null | undefined,
  initialComposerMode: ComposerMode | undefined,
): ComposerMode {
  if ((existingReply ?? "").trim() !== "") {
    return "manual";
  }

  return initialComposerMode ?? "template";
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
  const [replyText, setReplyText] = useState(existingReply ?? "");
  const [hasGenerated, setHasGenerated] = useState(false);
  const [usedTemplate, setUsedTemplate] = useState(false);
  const [composerMode, setComposerMode] = useState<ComposerMode>(() =>
    getInitialComposerMode(existingReply, initialComposerMode),
  );
  const [appliedTemplateName, setAppliedTemplateName] = useState<string | null>(
    null,
  );
  const [appliedTemplateId, setAppliedTemplateId] = useState<string | null>(
    null,
  );
  const isEditing = Boolean(existingReply);
  const replyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const templatePanelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setReplyText(existingReply ?? "");
      setHasGenerated(false);
      setUsedTemplate(false);
      setAppliedTemplateName(null);
      setAppliedTemplateId(null);
      setComposerMode(
        getInitialComposerMode(existingReply, initialComposerMode),
      );
    }
  }, [open, existingReply, initialComposerMode]);

  const handleTemplateSelect = (selection: TemplateSelectionResult): void => {
    setReplyText(selection.content);
    setUsedTemplate(true);
    setHasGenerated(false);
    setComposerMode("template");
    setAppliedTemplateId(selection.template.id);
    setAppliedTemplateName(selection.template.name);
    toast.success(t("template_applied_to_editor"));
  };

  const {
    execute: executeGenerate,
    isPending: isGenerating,
    error: generateError,
  } = useServerAction(generateAIResponse, {
    showSuccessToast: false,
    showErrorToast: false,
    onSuccess: (data) => {
      if ((data?.reply ?? "") !== "") {
        setReplyText(data.reply ?? "");
        setHasGenerated(true);
        setUsedTemplate(false);
        setAppliedTemplateId(null);
        setAppliedTemplateName(null);
        setComposerMode("ai");
        toast.success(t("ai_reply_generated"));
      }
    },
    onError: () => {
      toast.error(t("ai_reply_failed"));
    },
  });

  const { execute: executePostReply, isPending: isSubmitting } =
    useServerAction(postReply, {
      successMessage: t("reply_posted"),
      showErrorToast: true,
      onSuccess: () => {
        handleOpenChange(false);
        onSuccess?.();
      },
    });

  const handleOpenChange = (newOpen: boolean): void => {
    if (!newOpen) {
      setReplyText(existingReply ?? "");
      setHasGenerated(false);
      setUsedTemplate(false);
      setAppliedTemplateId(null);
      setAppliedTemplateName(null);
      setComposerMode(
        getInitialComposerMode(existingReply, initialComposerMode),
      );
    }

    onOpenChange(newOpen);
  };

  const handleGenerateAI = async (): Promise<void> => {
    setComposerMode("ai");
    setUsedTemplate(false);
    setAppliedTemplateId(null);
    setAppliedTemplateName(null);

    await executeGenerate({
      locationId,
      reviewerName: review.reviewerName,
      comment: review.comment,
      rating: review.starRating,
      businessName: locationName,
    });
  };

  const handleSubmit = async (): Promise<void> => {
    if (replyText.trim() === "") {
      toast.error(t("reply_required"));
      return;
    }

    await executePostReply({
      reviewId: review.id,
      replyText: replyText.trim(),
    });
  };

  const handleRegenerate = (): void => {
    setReplyText("");
    setHasGenerated(false);
    void handleGenerateAI();
  };

  const focusManualEditor = (): void => {
    setComposerMode("manual");
    requestAnimationFrame(() => {
      replyTextareaRef.current?.focus();
    });
  };

  const focusTemplateWorkflow = (): void => {
    setComposerMode("template");
    templatePanelRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  };

  const workflowCardClass = (mode: ComposerMode): string =>
    cn(
      "flex h-full flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all",
      composerMode === mode
        ? "border-orange-500 bg-orange-500/10 shadow-sm shadow-orange-500/10"
        : "border-orange-500/50 bg-zinc-900/60 hover:border-orange-500 hover:bg-orange-500/5",
    );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto bg-zinc-900 border-orange-500">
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
          <div className="rounded-xl border border-orange-500 bg-zinc-900/60 p-4">
            <div className="mb-2 flex items-start justify-between gap-4">
              <div>
                <p className="font-semibold">{review.reviewerName}</p>
                <p className="text-xs text-muted-foreground">{locationName}</p>
              </div>
              <StarRating rating={review.starRating} size="sm" />
            </div>
            <p className="text-sm text-muted-foreground">
              {(review.comment ?? "").trim() !== ""
                ? review.comment
                : t("no_review_comment")}
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold">
                {t("reply_paths_title")}
              </h3>
              <p className="text-xs text-muted-foreground">
                {t("reply_paths_desc")}
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <button
                type="button"
                onClick={focusTemplateWorkflow}
                className={workflowCardClass("template")}
              >
                <FileText className="h-4 w-4 text-amber-500" />
                <div>
                  <p className="text-sm font-medium">
                    {t("start_with_template")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("start_with_template_desc")}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  void (hasGenerated ? handleRegenerate() : handleGenerateAI())
                }
                disabled={isGenerating || isSubmitting}
                className={workflowCardClass("ai")}
              >
                <Sparkles className="h-4 w-4 text-blue-500" />
                <div>
                  <p className="text-sm font-medium">
                    {hasGenerated
                      ? t("regenerate_ai_draft")
                      : t("use_ai_draft")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("use_ai_draft_desc")}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={focusManualEditor}
                className={workflowCardClass("manual")}
              >
                <PenLine className="h-4 w-4 text-emerald-500" />
                <div>
                  <p className="text-sm font-medium">{t("write_manually")}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("write_manually_desc")}
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div
            ref={templatePanelRef}
            className={cn(
              "rounded-2xl transition-all",
              composerMode === "template" && "ring-1 ring-orange-500/40",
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

          {(hasGenerated || usedTemplate) && (
            <div className="flex items-center gap-2">
              <Badge
                variant="secondary"
                className={cn(
                  hasGenerated
                    ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                )}
              >
                {hasGenerated ? (
                  <>
                    <Sparkles className="mr-1 h-3 w-3" />
                    {t("ai_draft_ready")}
                  </>
                ) : (
                  <>
                    <FileText className="mr-1 h-3 w-3" />
                    {t("template_applied_badge")}
                  </>
                )}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {usedTemplate && appliedTemplateName !== null
                  ? t("template_applied_from", {
                      name: appliedTemplateName,
                    })
                  : t("reply_edit_hint")}
              </span>
            </div>
          )}

          <div className="space-y-2">
            <div>
              <label htmlFor="reply" className="text-sm font-medium">
                {t("reply_editor_label")}
              </label>
              <p className="text-xs text-muted-foreground">
                {t("reply_editor_desc")}
              </p>
            </div>

            <Textarea
              id="reply"
              value={replyText}
              onChange={(event) => setReplyText(event.target.value)}
              placeholder={t("reply_editor_placeholder")}
              className="min-h-[170px] resize-none bg-zinc-900/50 border-orange-500/60 text-white placeholder:text-zinc-500"
              maxLength={4096}
              disabled={isGenerating || isSubmitting}
              ref={replyTextareaRef}
            />

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {t("reply_character_count", { count: replyText.length })}
              </span>
              {hasGenerated && (
                <span className="flex items-center gap-1">
                  <PenLine className="h-3 w-3" />
                  {t("editable")}
                </span>
              )}
            </div>
          </div>

          {(generateError ?? "") !== "" && (
            <Alert variant="destructive">
              <AlertDescription className="flex items-center justify-between gap-3">
                <span>{generateError}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleGenerateAI()}
                  disabled={isGenerating}
                  className="border-red-300 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950"
                >
                  <RefreshCw
                    className={cn(
                      "mr-1 h-3 w-3",
                      isGenerating && "animate-spin",
                    )}
                  />
                  {t("retry")}
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {isGenerating && (
            <div className="rounded-xl border border-orange-500 bg-gradient-to-r from-blue-500/10 via-background to-orange-500/10 p-4">
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  <div
                    className="h-2 w-2 animate-pulse rounded-full bg-blue-500"
                    style={{ animationDelay: "0ms" }}
                  />
                  <div
                    className="h-2 w-2 animate-pulse rounded-full bg-blue-500"
                    style={{ animationDelay: "150ms" }}
                  />
                  <div
                    className="h-2 w-2 animate-pulse rounded-full bg-blue-500"
                    style={{ animationDelay: "300ms" }}
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  {t("ai_crafting_response")}
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleOpenChange(false)}
            disabled={isSubmitting || isGenerating}
          >
            <X className="mr-2 h-4 w-4" />
            {t("cancel")}
          </Button>
          <Button
            onClick={() => void handleSubmit()}
            disabled={isGenerating || replyText.trim() === ""}
            isLoading={isSubmitting}
            loadingText={isEditing ? t("updating_reply") : t("posting_reply")}
            className="gap-2"
          >
            <Send className="h-4 w-4" />
            {isEditing ? t("update_reply") : t("post_reply")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
