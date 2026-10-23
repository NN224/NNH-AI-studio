"use client";

import type { JSX } from "react";
import { Sparkles, PenLine, Edit3, Lock, Trash2 } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { ReviewCardReview } from "./review-card-helpers";

interface ReviewCardActionsProps {
  review: ReviewCardReview;
  hasDraftReply: boolean;
  canDraftReplies?: boolean;
  canDraftAIReply: boolean;
  onGenerateAIReply?: (review: ReviewCardReview) => void;
  onWriteReply?: (review: ReviewCardReview) => void;
  onEditReply?: (review: ReviewCardReview) => void;
  onShowDeleteConfirm: () => void;
}

export function ReviewCardActions({
  review,
  hasDraftReply,
  canDraftReplies,
  canDraftAIReply,
  onGenerateAIReply,
  onWriteReply,
  onEditReply,
  onShowDeleteConfirm,
}: ReviewCardActionsProps): JSX.Element {
  const t = useTranslations("review_card");
  const tPlan = useTranslations("plan");

  return (
    <>
      {review.isReplied ? (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
            <div className="h-2 w-2 rounded-full bg-green-600 dark:bg-green-400"></div>
            <span className="text-sm font-medium">{t("replied")}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => onEditReply?.(review)}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              <Edit3 className="h-3.5 w-3.5" />
              {t("edit_reply")}
            </Button>
            <Button
              onClick={(e) => {
                e.stopPropagation();
                onShowDeleteConfirm();
              }}
              variant="ghost"
              size="sm"
              className="gap-2 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t("delete_reply")}
            </Button>
          </div>
        </div>
      ) : hasDraftReply ? (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <div className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-400"></div>
            <span className="text-sm font-medium">{t("pending_approval")}</span>
          </div>
          <Button
            onClick={() => onEditReply?.(review)}
            variant="outline"
            size="sm"
            className="gap-2 border-amber-500/40 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
          >
            <Edit3 className="h-3.5 w-3.5" />
            {t("edit_draft")}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row gap-2">
          {canDraftAIReply ? (
            <Button
              onClick={() => onGenerateAIReply?.(review)}
              className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-ui-12 shadow-md hover:shadow-lg transition-all gap-2"
            >
              <Sparkles className="h-4 w-4" />
              {t("generate_ai_reply")}
            </Button>
          ) : (
            <Button
              asChild
              variant="outline"
              className="flex-1 gap-2 border-purple-500/30 bg-purple-500/5 hover:bg-purple-500/10 text-purple-600 dark:text-purple-400"
            >
              <Link href="/pricing" title={tPlan("upgrade_cta")}>
                <Lock className="h-4 w-4" />
                {canDraftReplies === false
                  ? tPlan("upgrade_required_title")
                  : tPlan("quota_exceeded_title")}
              </Link>
            </Button>
          )}
          <Button
            onClick={() => onWriteReply?.(review)}
            variant="outline"
            className="flex-1 gap-2"
          >
            <PenLine className="h-4 w-4" />
            {t("write_reply")}
          </Button>
        </div>
      )}
    </>
  );
}
