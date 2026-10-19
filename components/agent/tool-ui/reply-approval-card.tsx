"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import { toast } from "sonner";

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
}: ReplyApprovalCardProps): React.ReactElement {
  const t = useTranslations("agent");
  const [isApproving, setIsApproving] = useState(false);
  const [isApproved, setIsApproved] = useState(false);
  const [isRejected, setIsRejected] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedReply, setEditedReply] = useState(replyText);
  // Posting a draft that already exists is free on every plan: the monthly
  // allowance is spent when a draft is generated, not when it is approved.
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
    try {
      await onApprove(reviewId, finalReply);
      setIsApproved(true);
      setIsEditing(false);
      toast.success(t("reply_posted_success"));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("error_post_reply"),
      );
    } finally {
      setIsApproving(false);
    }
  };

  // 📋 Allow copying text (even for free users)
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
    toast(t("action_rejected"));
  };

  if (isRejected) {
    return <></>;
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "p-4 border border-brand/30 bg-zinc-950/40 backdrop-blur-xl rounded-xl shadow-xl transition-all duration-500",
          isApproved && "border-green-500/30 bg-green-950/20",
        )}
      >
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <div className="size-8 rounded-lg bg-brand/20 flex items-center justify-center">
            <MessageSquare className="size-4 text-brand" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              {t("generated_reply")}
              {isApproved && <CheckCircle2 className="size-4 text-green-400" />}
            </h4>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Badge
                variant="outline"
                className="text-[10px] px-1.5 py-0 border-brand/40 text-brand"
              >
                {usedDNA.tone}
              </Badge>
              {usedDNA.emojis && (
                <Badge
                  variant="outline"
                  className="text-[10px] px-1.5 py-0 border-blue-400/40 text-blue-400"
                >
                  {t("emojis")}
                </Badge>
              )}
              {usedDNA.discount && (
                <Badge
                  variant="outline"
                  className="text-[10px] px-1.5 py-0 border-green-400/40 text-green-400"
                >
                  {t("discount")}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Existing Reply Notice if Replacing */}
        {existingReply ? (
          <div className="mb-3 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs">
            <span className="font-medium text-amber-300 block mb-1">
              {t("replacing_existing_reply")}
            </span>
            <p className="text-zinc-400 line-clamp-3 italic">
              &ldquo;{existingReply}&rdquo;
            </p>
            {note ? (
              <p className="text-[11px] text-amber-200/80 mt-1">{note}</p>
            ) : null}
          </div>
        ) : null}

        {/* Reply Text */}
        <div className="mb-4">
          {isEditing ? (
            <Textarea
              value={editedReply}
              onChange={(e) => setEditedReply(e.target.value)}
              className="min-h-[120px] bg-zinc-900/50 border-white/10 text-gray-300 text-sm resize-none focus:border-brand/50 focus:ring-brand/20"
              placeholder={t("edit_reply_placeholder")}
              aria-label={t("edit_reply_label")}
            />
          ) : (
            <div className="p-3 rounded-lg bg-zinc-900/50 border border-white/5">
              <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
                {editedReply}
              </p>
            </div>
          )}
        </div>

        {/* Actions */}
        {!isApproved && (
          <div className="flex items-center gap-2">
            {/* 📋 Copy Button (Always Available) */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleCopy()}
              className="border-white/10 text-gray-400 hover:text-white hover:bg-white/5 gap-1"
              aria-label={t("copy_message")}
            >
              <Copy className="size-4" />
              {t("copy_message")}
            </Button>

            {/* ✏️ Edit/Cancel Button */}
            {isEditing ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleCancelEdit()}
                className="border-white/10 text-gray-400 hover:text-white hover:bg-white/5 gap-1"
                aria-label={t("cancel_editing_label")}
              >
                <X className="size-4" />
                {t("cancel")}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleEdit()}
                className="border-white/10 text-gray-400 hover:text-white hover:bg-white/5 gap-1"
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
              className="border-white/10 text-gray-400 hover:text-white hover:bg-white/5 gap-1"
            >
              <XCircle className="size-4" />
              {t("reject")}
            </Button>

            {/* 🚀 Post Button */}
            <Button
              onClick={() => void handleApprove()}
              disabled={isApproving || (isEditing && !editedReply.trim())}
              className="flex-1 bg-brand hover:bg-brand-hover text-white gap-2"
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

        {isApproved && (
          <div className="flex items-center gap-2 text-green-400 text-sm">
            <CheckCircle2 className="size-4" />
            <span>{t("reply_posted_to_gbp")}</span>
          </div>
        )}
      </motion.div>
    </>
  );
}
