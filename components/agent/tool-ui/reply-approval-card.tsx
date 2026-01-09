"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, Loader2, MessageSquare, Pencil, X } from "lucide-react";
import { cn } from "@/lib/utils";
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
}: ReplyApprovalCardProps) {
  const t = useTranslations("agent");
  const [isApproving, setIsApproving] = useState(false);
  const [isApproved, setIsApproved] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedReply, setEditedReply] = useState(replyText);

  const handleApprove = async () => {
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

  const handleEdit = () => {
    setEditedReply(replyText);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setEditedReply(replyText);
    setIsEditing(false);
  };

  return (
    <Card
      className={cn(
        "p-4 border-[#FF8C00]/30 bg-gradient-to-br from-[#0B0B0F] to-zinc-900/50",
        isApproved &&
          "border-green-500/30 bg-gradient-to-br from-green-950/20 to-zinc-900/50",
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <div className="size-8 rounded-lg bg-[#FF8C00]/20 flex items-center justify-center">
          <MessageSquare className="size-4 text-[#FF8C00]" />
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-semibold text-white flex items-center gap-2">
            {t("generated_reply")}
            {isApproved && <CheckCircle2 className="size-4 text-green-400" />}
          </h4>
          <div className="flex items-center gap-1.5 mt-0.5">
            <Badge
              variant="outline"
              className="text-[10px] px-1.5 py-0 border-[#FF8C00]/40 text-[#FF8C00]"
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

      {/* Reply Text */}
      <div className="mb-4">
        {isEditing ? (
          <Textarea
            value={editedReply}
            onChange={(e) => setEditedReply(e.target.value)}
            className="min-h-[120px] bg-zinc-900/50 border-white/10 text-gray-300 text-sm resize-none focus:border-[#FF8C00]/50 focus:ring-[#FF8C00]/20"
            placeholder={t("edit_reply_placeholder")}
            aria-label={t("edit_reply_label")}
          />
        ) : (
          <div className="p-3 rounded-lg bg-zinc-900/50 border border-white/5">
            <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
              {replyText}
            </p>
          </div>
        )}
      </div>

      {/* Actions */}
      {!isApproved && (
        <div className="flex items-center gap-2">
          <Button
            onClick={handleApprove}
            disabled={isApproving || (isEditing && !editedReply.trim())}
            className="flex-1 bg-[#FF8C00] hover:bg-[#FF6B00] text-white gap-2"
            size="sm"
            aria-label={
              isEditing ? t("save_and_post_label") : t("approve_and_post_label")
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
          {isEditing ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleCancelEdit}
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
              onClick={handleEdit}
              className="border-white/10 text-gray-400 hover:text-white hover:bg-white/5 gap-1"
              aria-label={t("edit_reply_aria")}
            >
              <Pencil className="size-4" />
              {t("edit")}
            </Button>
          )}
        </div>
      )}

      {isApproved && (
        <div className="flex items-center gap-2 text-green-400 text-sm">
          <CheckCircle2 className="size-4" />
          <span>{t("reply_posted_to_gbp")}</span>
        </div>
      )}
    </Card>
  );
}
