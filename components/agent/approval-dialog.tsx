"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AlertCircle, CheckCircle, Edit2 } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";

interface UsedDNA {
  tone: string;
  emojis: boolean;
  discount: boolean;
}

interface ApprovalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action: "reply_to_review" | "create_post";
  preview: string;
  data: {
    reviewId?: string;
    replyText?: string;
    locationId?: string;
    content?: string;
    callToAction?: string;
    usedDNA?: UsedDNA;
  };
  onApprove: (editedContent?: string) => void;
  onReject: () => void;
}

export function ApprovalDialog({
  open,
  onOpenChange,
  action,
  preview,
  data,
  onApprove,
  onReject,
}: ApprovalDialogProps) {
  const t = useTranslations("agent");
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(preview);

  const actionLabels = {
    reply_to_review: t("reply_to_review"),
    create_post: t("create_post"),
  };

  const handleApprove = () => {
    onApprove(isEditing ? editedContent : undefined);
    onOpenChange(false);
  };

  const handleReject = () => {
    onReject();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="size-5 text-amber-500" />
            {t("approval_required")}: {actionLabels[action]}
          </DialogTitle>
          <DialogDescription>
            {action === "reply_to_review"
              ? t("review_reply_before_publishing")
              : t("review_post_before_publishing")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">
                {isEditing ? t("edit_content") : t("preview")}
              </label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsEditing(!isEditing)}
              >
                <Edit2 className="size-3 mr-1" />
                {isEditing ? t("cancel_edit") : t("edit")}
              </Button>
            </div>

            {isEditing ? (
              <Textarea
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                rows={8}
                className="font-mono text-sm"
              />
            ) : (
              <div className="p-4 border rounded-lg bg-muted/50">
                <p className="whitespace-pre-wrap">{preview}</p>
              </div>
            )}
          </div>

          {action === "reply_to_review" && data.usedDNA && (
            <div className="flex gap-2">
              <Badge variant="outline">
                {t("tone")}: {data.usedDNA.tone}
              </Badge>
              {data.usedDNA.emojis && (
                <Badge variant="outline">{t("with_emojis")}</Badge>
              )}
              {data.usedDNA.discount && (
                <Badge variant="outline">{t("includes_discount")}</Badge>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleReject}>
            {t("reject")}
          </Button>
          <Button onClick={handleApprove}>
            <CheckCircle className="size-4 mr-2" />
            {t("approve_publish")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
