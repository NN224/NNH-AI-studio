"use client";

import { goToPublicPage } from "@/lib/i18n/navigate";
import { useState, useMemo, useTransition } from "react";
import { motion } from "framer-motion";
import { CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { StarRating } from "@/components/ui/star-rating";
import { CheckCircle2, X, Edit3, Loader2, Brain } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { learnFromEdit } from "@/app/actions/ai-learning";
import type { ReviewDraftData } from "@/app/data/overview";

export type DraftActionHandler = (draftId: string) => void | Promise<void>;
export type DraftEditHandler = (
  draftId: string,
  newReply: string,
) => void | Promise<void>;

interface ReviewDraftCardProps {
  draft: ReviewDraftData;
  onApprove?: DraftActionHandler;
  onReject?: DraftActionHandler;
  onEdit?: DraftEditHandler;
  canLearnFromEdits?: boolean;
}

export function ReviewDraftCard({
  draft,
  onApprove,
  onReject,
  onEdit,
  canLearnFromEdits = true,
}: ReviewDraftCardProps): React.JSX.Element {
  const t = useTranslations("daily_brief");
  const tPlan = useTranslations("plan");
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [editedReply, setEditedReply] = useState(draft.draftReply);
  const [isLoading, setIsLoading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const originalAiText = useMemo(
    (): string => draft.draftReply.trim(),
    [draft.draftReply],
  );

  const reviewerName = draft.review?.reviewerName ?? "";
  const hasReviewerName = reviewerName !== "";
  const reviewerInitial = hasReviewerName ? reviewerName.charAt(0) : "?";
  const displayReviewerName = hasReviewerName ? reviewerName : t("anonymous");
  const starRating = draft.review?.starRating ?? null;
  const hasStarRating = starRating !== null && starRating !== undefined;
  const commentText = draft.review?.comment ?? "";
  const hasComment = commentText.trim().length > 0;

  const confidence =
    draft.confidence !== null && draft.confidence !== ""
      ? Number.parseFloat(draft.confidence)
      : 0;
  const isHighConfidence = confidence >= 0.85;

  const handleApprove = (): void => {
    if (onApprove === undefined) return;
    startTransition(() => {
      void (async (): Promise<void> => {
        try {
          await Promise.resolve(onApprove(draft.id));
          toast.success(t("draft_approved"));
        } catch {
          toast.error(t("failed_to_approve"));
        }
      })();
    });
  };

  const handleReject = (): void => {
    if (onReject === undefined) return;
    startTransition(() => {
      void (async (): Promise<void> => {
        try {
          await Promise.resolve(onReject(draft.id));
          toast.success(t("draft_rejected"));
        } catch {
          toast.error(t("failed_to_reject"));
        }
      })();
    });
  };

  const handleSaveEdit = async (): Promise<void> => {
    if (onEdit === undefined) return;
    setIsLoading(true);
    try {
      await Promise.resolve(onEdit(draft.id, editedReply));
      const hasUserEdits = editedReply.trim() !== originalAiText;
      if (hasUserEdits && canLearnFromEdits) {
        const learnResult = await learnFromEdit({
          draftId: draft.id,
          originalText: originalAiText,
          editedText: editedReply.trim(),
          wasApproved: true,
        });
        const learnError = learnResult as {
          code?: string;
          used?: number;
          limit?: number;
        };
        if (
          !learnResult.success &&
          (learnError.code === "UPGRADE_REQUIRED" ||
            learnError.code === "QUOTA_EXCEEDED")
        ) {
          const isQuota = learnError.code === "QUOTA_EXCEEDED";
          toast.error(
            isQuota
              ? tPlan("quota_exceeded_title")
              : tPlan("upgrade_required_title"),
            {
              description: isQuota
                ? tPlan("quota_exceeded_desc", {
                    used: learnError.used ?? 0,
                    limit: learnError.limit ?? 0,
                  })
                : tPlan("upgrade_required_desc"),
              action: {
                label: tPlan("upgrade_cta"),
                onClick: () => {
                  goToPublicPage("/pricing");
                },
              },
            },
          );
        }
      }
      setIsEditing(false);
      toast.success(t("draft_updated"));
    } catch {
      toast.error(t("failed_to_update"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl p-4 shadow-xl space-y-3 relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-brand/5 to-orange-500/5 pointer-events-none" />
      <div className="pb-1 relative z-10">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="size-10">
              <AvatarFallback className="bg-zinc-800 text-zinc-400">
                {reviewerInitial}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-sm font-medium">
                {displayReviewerName}
              </CardTitle>
              {hasStarRating && (
                <StarRating rating={starRating ?? 0} size="sm" />
              )}
            </div>
          </div>
          <Badge
            variant="outline"
            className={cn(
              "text-xs",
              isHighConfidence
                ? "border-green-500/30 text-green-400"
                : "border-amber-500/30 text-amber-400",
            )}
          >
            <Brain className="size-3 mr-1" />
            {Math.round(confidence * 100)}%
          </Badge>
        </div>
        {hasComment && (
          <CardDescription className="mt-2 text-zinc-400 italic">
            &ldquo;{commentText}&rdquo;
          </CardDescription>
        )}
      </div>
      <div className="space-y-3 relative z-10">
        {isEditing ? (
          <Textarea
            value={editedReply}
            onChange={(e) => setEditedReply(e.target.value)}
            className="min-h-[100px] bg-zinc-900/50 border-white/10 focus:border-brand/50"
          />
        ) : (
          <p className="text-sm text-zinc-300">{draft.draftReply}</p>
        )}
      </div>
      <Separator className="bg-white/5 relative z-10" />
      <div className="pt-1 flex flex-wrap gap-2 relative z-10">
        {isEditing ? (
          <>
            <Button
              size="sm"
              onClick={() => {
                void handleSaveEdit();
              }}
              disabled={isLoading}
              className="bg-green-600 hover:bg-green-700"
            >
              {isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                t("save")
              )}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setIsEditing(false);
                setEditedReply(draft.draftReply);
              }}
            >
              {t("cancel")}
            </Button>
          </>
        ) : (
          <>
            <Button
              size="sm"
              onClick={handleApprove}
              disabled={isPending || isLoading}
              className="bg-green-600 hover:bg-green-700"
            >
              {isPending || isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <>
                  <CheckCircle2 className="size-4 mr-1" />
                  {t("approve")}
                </>
              )}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setIsEditing(true);
              }}
              disabled={isPending || isLoading}
            >
              <Edit3 className="size-4 mr-1" />
              {t("edit")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleReject}
              disabled={isPending || isLoading}
              className="text-red-400 hover:text-red-300"
            >
              <X className="size-4 mr-1" />
              {t("reject")}
            </Button>
          </>
        )}
      </div>
    </motion.div>
  );
}
