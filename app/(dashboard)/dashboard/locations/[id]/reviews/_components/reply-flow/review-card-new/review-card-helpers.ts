import { useTranslations } from "next-intl";

export interface ReviewCardReview {
  id: string;
  locationId: string;
  reviewerName: string;
  reviewerPhotoUrl: string | null;
  starRating: number;
  comment: string | null;
  reply: string | null;
  isReplied: boolean;
  reviewDate: Date;
}

type ReviewCardTranslations = ReturnType<
  typeof useTranslations<"review_card">
>;

// Format relative time
export function formatRelativeTime(
  date: Date | null | undefined,
  t: ReviewCardTranslations,
): string {
  // Handle invalid dates
  if (date === null || date === undefined) return "";

  const now = new Date();
  const reviewDate = new Date(date);

  // Check if date is valid
  if (Number.isNaN(reviewDate.getTime())) return "";

  const diffInMs = now.getTime() - reviewDate.getTime();
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInMinutes < 1) return t("just_now");
  if (diffInMinutes < 60) return t("minutes_ago", { count: diffInMinutes });
  if (diffInHours < 24) return t("hours_ago", { count: diffInHours });
  if (diffInDays === 1) return t("yesterday");
  if (diffInDays < 7) return t("days_ago", { count: diffInDays });
  if (diffInDays < 30) {
    return t("weeks_ago", { count: Math.floor(diffInDays / 7) });
  }
  if (diffInDays < 365) {
    return t("months_ago", { count: Math.floor(diffInDays / 30) });
  }
  return t("years_ago", { count: Math.floor(diffInDays / 365) });
}
