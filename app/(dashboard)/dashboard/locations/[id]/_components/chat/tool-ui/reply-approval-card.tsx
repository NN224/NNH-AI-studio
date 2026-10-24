"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  CheckCircle2,
  Loader2,
  MessageSquare,
  Pencil,
  X,
  XCircle,
  Copy,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import { toast } from "sonner";
import { markToolCallResolvedAction } from "@/app/actions/chat";
import type { ToolCallResolution } from "../tool-parts";

interface ReplyApprovalCardProps {
  reviewId: string;
  replyText: string;
  usedDNA: {
    tone: string;
    emojis: boolean;
    discount: boolean;
  };
  onApprove?: (reviewId: string, replyText: string) => Promise<void>;
  existingReply?: string | null;
  note?: string | null;
  toolCallId?: string;
  chatId?: string;
  resolution?: ToolCallResolution;
}

/**
 * Generative UI component for displaying generated review replies
 * Shows the reply with DNA metadata and approval controls
 */
export function ReplyApprovalCard({
  reviewId,
  replyText,
  usedDNA,
  onApprove,
  existingReply,
  note,
  toolCallId,
  chatId,
  resolution,
}: ReplyApprovalCardProps): React.ReactElement {
  const t = useTranslations("agent");
  const [isApproving, setIsApproving] = useState(false);
  const [isApproved, setIsApproved] = useState(
    resolution?.status === "approved",
  );
  const [isRejected, setIsRejected] = useState(
    resolution?.status === "rejected",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedReply, setEditedReply] = useState(replyText);

  const handleApprove = async (): Promise<void> => {
    if (!onApprove) {
      toast.error(t("error_approval_not_configured"));
      return;
    }

    const finalReply = isEditing ? editedReply : replyText;

    if (!finalReply.trim()) {
      toast.error(t("error_reply_empty"));
      return;
    }

    setIsApproving(true);
    setErrorMessage(null);
    try {
      await onApprove(reviewId, finalReply);
      setIsApproved(true);
      setIsEditing(false);

      if (chatId && toolCallId) {
        void markToolCallResolvedAction({
          chatId,
          toolCallId,
          status: "approved",
        });
      }

      toast.success(t("reply_posted_success"));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : t("error_post_reply");
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsApproving(false);
    }
  };

  const handleCopy = async (): Promise<void> => {
    const copiedSuccessfully = await copyTextToClipboard(editedReply);

    if (!copiedSuccessfully) {
      toast.error(t("copy_failed_to_clipboard"));
      return;
    }

    toast.success(t("reply_copied_to_clipboard"), {
      icon: "✅",
    });
  };

  const handleEdit = (): void => {
    setIsEditing(true);
  };

  const handleCancelEdit = (): void => {
    setEditedReply(replyText);
    setIsEditing(false);
  };

  const handleReject = (): void => {
    setIsRejected(true);
    if (chatId && toolCallId) {
      void markToolCallResolvedAction({
        chatId,
        toolCallId,
        status: "rejected",
      });
    }
    toast(t("action_rejected"));
  };

  const isResolved = isApproved || isRejected;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card
        size="compact"
        className={cn(
          isApproved && "border-success-border/30 bg-success-bg/10",
          isRejected && "border-ui-4/40 bg-ui-2/30",
        )}
      >
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <div className="size-8 rounded-lg bg-ui-3 flex items-center justify-center">
            <MessageSquare className="size-4 text-ui-8" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-ui-12 flex items-center gap-2">
              <span>{t("generated_reply")}</span>
              {isApproved && (
                <CheckCircle2 className="size-4 text-success shrink-0" />
              )}
              {isRejected && <XCircle className="size-4 text-ui-7 shrink-0" />}
            </h4>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <Badge
                variant="outline"
                className="text-xs px-1.5 py-0 font-normal border-ui-4 text-ui-8"
              >
                {usedDNA.tone}
              </Badge>
              {usedDNA.emojis && (
                <Badge
                  variant="outline"
                  className="text-xs px-1.5 py-0 font-normal border-ui-4 text-ui-8"
                >
                  {t("emojis")}
                </Badge>
              )}
              {usedDNA.discount && (
                <Badge
                  variant="outline"
                  className="text-xs px-1.5 py-0 font-normal border-ui-4 text-ui-8"
                >
                  {t("discount")}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Existing Reply Notice if Replacing */}
        {existingReply ? (
          <div className="mb-3 p-2.5 rounded-lg bg-warning-bg/10 border border-warning-border/20 text-xs">
            <span className="font-medium text-warning block mb-1">
              {t("replacing_existing_reply")}
            </span>
            <p dir="auto" className="text-ui-7 line-clamp-3 italic">
              &ldquo;{existingReply}&rdquo;
            </p>
            {note ? (
              <p className="text-caption text-warning/80 mt-1">{note}</p>
            ) : null}
          </div>
        ) : null}

        {/* Reply Text */}
        <div className="mb-4">
          {isEditing && !isResolved ? (
            <Textarea
              dir="auto"
              value={editedReply}
              onChange={(e) => setEditedReply(e.target.value)}
              className="min-h-[120px] resize-none"
              placeholder={t("edit_reply_placeholder")}
              aria-label={t("edit_reply_label")}
            />
          ) : (
            <Card size="compact" className="p-3">
              <p
                dir="auto"
                className="text-sm text-ui-8 leading-relaxed whitespace-pre-wrap text-start"
              >
                {editedReply}
              </p>
            </Card>
          )}
        </div>

        {/* Inline Error with Retry */}
        {errorMessage && !isResolved && (
          <div className="mb-3 flex items-center justify-between gap-2 p-2.5 rounded-lg bg-danger-bg/10 border border-danger-border/30 text-xs text-danger">
            <div className="flex items-center gap-1.5 min-w-0">
              <AlertCircle className="size-4 shrink-0 text-danger" />
              <span className="truncate">{errorMessage}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleApprove()}
              disabled={isApproving}
              className="h-7 px-2.5 text-xs border-danger-border/40 text-danger hover:bg-danger-bg/20 shrink-0 gap-1"
            >
              <RotateCcw className="size-3" />
              {t("retry")}
            </Button>
          </div>
        )}

        {/* Actions */}
        {!isResolved && (
          <div className="flex items-center gap-2">
            {/* Copy Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleCopy()}
              className="border-ui-12/10 text-ui-7 hover:text-ui-12 hover:bg-ui-12/5 gap-1"
              aria-label={t("copy_message")}
            >
              <Copy className="size-4" />
              {t("copy_message")}
            </Button>

            {/* Edit/Cancel Button */}
            {isEditing ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancelEdit}
                className="border-ui-12/10 text-ui-7 hover:text-ui-12 hover:bg-ui-12/5 gap-1"
                aria-label={t("cancel_editing_label")}
              >
                <X className="size-4" />
                {t("cancel")}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={handleEdit}
                className="border-ui-12/10 text-ui-7 hover:text-ui-12 hover:bg-ui-12/5 gap-1"
                aria-label={t("edit_reply_aria")}
              >
                <Pencil className="size-4" />
                {t("edit")}
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={handleReject}
              disabled={isApproving}
              className="border-ui-12/10 text-ui-7 hover:text-ui-12 hover:bg-ui-12/5 gap-1"
            >
              <XCircle className="size-4" />
              {t("reject")}
            </Button>

            {/* Approve / Post Button */}
            <Button
              onClick={() => void handleApprove()}
              disabled={isApproving || (isEditing && !editedReply.trim())}
              className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
              size="sm"
              aria-label={
                isEditing
                  ? t("save_and_post_label")
                  : t("approve_and_post_label")
              }
            >
              {isApproving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {t("posting")}
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" />
                  {isEditing ? t("save_and_post") : t("approve_and_post")}
                </>
              )}
            </Button>
          </div>
        )}

        {/* Read-only Resolved States */}
        {isApproved && (
          <div className="flex items-center gap-2 text-success text-sm">
            <CheckCircle2 className="size-4 shrink-0" />
            <Badge
              variant="outline"
              className="border-success-border/40 text-success bg-success-bg/10"
            >
              {t("approved")}
            </Badge>
            <span className="text-xs text-ui-7">
              {t("reply_posted_to_gbp")}
            </span>
          </div>
        )}

        {isRejected && (
          <div className="flex items-center gap-2 text-ui-7 text-sm">
            <XCircle className="size-4 shrink-0" />
            <Badge
              variant="outline"
              className="border-ui-5 text-ui-7 bg-ui-3/40"
            >
              {t("rejected")}
            </Badge>
          </div>
        )}
      </Card>
    </motion.div>
  );
}
