import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

export type SortBy =
  | "date_desc"
  | "date_asc"
  | "rating_desc"
  | "rating_asc"
  | "pending_first";

export type ReplyDialogMode = "template" | "ai" | "manual";

export interface Review {
  id: string;
  reviewerName: string;
  reviewerPhotoUrl?: string | null;
  starRating: number;
  comment: string | null;
  createTime: string;
  updateTime: string;
  reply?: string | null;
  isReplied: boolean;
}

export interface Stats {
  totalCount: number;
  averageRating: number;
  pendingCount: number;
  repliedCount: number;
}

export type ReviewActionRow = {
  id: string;
  reviewerName?: string | null;
  reviewerPhotoUrl?: string | null;
  starRating?: number | null;
  comment?: string | null;
  reply?: string | null;
  isReplied?: boolean | null;
  createTime?: string | null;
  updateTime?: string | null;
  reviewDate?: string | Date | null;
  createdAt?: string | Date | null;
};

export type PlanErrorResult = {
  code?: string;
  used?: number;
  limit?: number;
};

export function toIsoString(value: string | Date | null | undefined): string {
  if (value instanceof Date) {
    return value.toISOString();
  }

  return typeof value === "string" ? value : "";
}

export function normalizeReviewRow(review: ReviewActionRow): Review {
  return {
    id: review.id,
    reviewerName:
      (review.reviewerName ?? "").trim() !== ""
        ? (review.reviewerName as string)
        : "Anonymous",
    reviewerPhotoUrl: review.reviewerPhotoUrl ?? null,
    starRating:
      review.starRating !== null &&
      review.starRating !== undefined &&
      !Number.isNaN(review.starRating)
        ? review.starRating
        : 5,
    comment: review.comment ?? null,
    createTime: toIsoString(review.createTime ?? review.reviewDate),
    updateTime: toIsoString(review.updateTime ?? review.createdAt),
    reply: (review.reply ?? "").trim() !== "" ? (review.reply ?? null) : null,
    isReplied: review.isReplied === true,
  };
}

export function hasDraftReply(
  review: Pick<Review, "reply" | "isReplied">,
): boolean {
  return (review.reply ?? "").trim() !== "" && review.isReplied !== true;
}

export function canGenerateReplyDraft(
  review: Pick<Review, "reply" | "isReplied">,
): boolean {
  return review.isReplied !== true && !hasDraftReply(review);
}

export function isPlanErrorCode(code: string | undefined): boolean {
  return code === "UPGRADE_REQUIRED" || code === "QUOTA_EXCEEDED";
}

export function isNegativeReview(starRating: number): boolean {
  return starRating <= 3;
}

export function usePlanErrorToast(): (result: PlanErrorResult) => void {
  const tPlan = useTranslations("plan");
  const router = useRouter();

  return useCallback(
    (result: PlanErrorResult): void => {
      const isQuota = result.code === "QUOTA_EXCEEDED";
      toast.error(
        isQuota
          ? tPlan("quota_exceeded_title")
          : tPlan("upgrade_required_title"),
        {
          id: "plan-error",
          description: isQuota
            ? tPlan("quota_exceeded_desc", {
                used: result.used ?? 0,
                limit: result.limit ?? 0,
              })
            : tPlan("upgrade_required_desc"),
          action: {
            label: tPlan("upgrade_cta"),
            onClick: () => router.push("/pricing"),
          },
        },
      );
    },
    [tPlan, router],
  );
}
