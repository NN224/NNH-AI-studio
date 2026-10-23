"use client";

import type React from "react";
import { X, Send } from "lucide-react";
import { DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

interface ReplyDialogFooterProps {
  isEditing: boolean;
  isSubmitting: boolean;
  isGenerating: boolean;
  replyText: string;
  onCancel: () => void;
  onSubmit: () => void;
}

export function ReplyDialogFooter({
  isEditing,
  isSubmitting,
  isGenerating,
  replyText,
  onCancel,
  onSubmit,
}: ReplyDialogFooterProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  return (
    <DialogFooter className="gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={onCancel}
        disabled={isSubmitting || isGenerating}
      >
        <X className="me-2 h-4 w-4" />
        {t("cancel")}
      </Button>
      <Button
        onClick={onSubmit}
        disabled={isGenerating || replyText.trim() === ""}
        isLoading={isSubmitting}
        loadingText={isEditing ? t("updating_reply") : t("posting_reply")}
        className="gap-2"
      >
        <Send className="h-4 w-4" />
        {isEditing ? t("update_reply") : t("post_reply")}
      </Button>
    </DialogFooter>
  );
}
