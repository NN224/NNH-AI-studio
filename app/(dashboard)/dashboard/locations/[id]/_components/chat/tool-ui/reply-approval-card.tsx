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
} from "lucide-react";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import { toast } from "sonner";
import { markToolCallResolvedAction } from "@/app/actions/chat";
import type { ToolCallResolution } from "../tool-parts";
import { InlineError } from "./inline-error";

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
  const toneKey = `preview_value_voice_tone_${usedDNA.tone}`;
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
      <Card size="compact">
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
              {isRejected && (
                <XCircle className="size-4 text-muted-foreground shrink-0" />
              )}
            </h4>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              {/* Raw tone tokens are English; show only tones with a label */}
              {t.has(toneKey) && (
                <Badge variant="outline" className="font-normal">
                  {t(toneKey)}
                </Badge>
              )}
              {usedDNA.emojis && (
                <Badge variant="outline" className="font-normal">
                  {t("emojis")}
                </Badge>
              )}
              {usedDNA.discount && (
                <Badge variant="outline" className="font-normal">
                  {t("discount")}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Existing Reply Notice if Replacing */}
        {existingReply ? (
          <Card size="compact" className="mb-3 p-2.5 text-xs">
            <span className="font-medium text-warning block mb-1">
              {t("replacing_existing_reply")}
            </span>
            <p dir="auto" className="text-muted-foreground line-clamp-3 italic">
              &ldquo;{existingReply}&rdquo;
            </p>
            {note ? (
              <p className="text-caption text-warning mt-1">{note}</p>
            ) : null}
          </Card>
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

        {errorMessage && !isResolved && (
          <div className="mb-3">
            <InlineError
              message={errorMessage}
              onRetry={() => void handleApprove()}
              isRetrying={isApproving}
            />
          </div>
        )}

        {/* Actions */}
        {!isResolved && (
          <div className="flex flex-wrap items-center gap-2">
            {/* Copy Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleCopy()}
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
            >
              <XCircle className="size-4" />
              {t("reject")}
            </Button>

            {/* Approve / Post Button */}
            <Button
              onClick={() => void handleApprove()}
              disabled={isApproving || (isEditing && !editedReply.trim())}
              className="flex-1"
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
            <Badge variant="outline" className="text-success">
              {t("approved")}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {t("reply_posted_to_gbp")}
            </span>
          </div>
        )}

        {isRejected && (
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <XCircle className="size-4 shrink-0" />
            <Badge variant="outline" className="text-muted-foreground">
              {t("rejected")}
            </Badge>
          </div>
        )}
      </Card>
    </motion.div>
  );
}
