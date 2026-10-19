import { escapeHtml, renderEmailLayout } from "@/lib/email/layout";

export interface ReviewAlertItem {
  id: string;
  reviewerName: string | null;
  starRating: number | null;
  comment: string | null;
  reviewDate: Date;
}

export interface ReviewAlertSettings {
  urgentReviews: string[];
  newReviews: string[];
}

export interface SelectReviewsResult {
  reviews: ReviewAlertItem[];
  totalCount: number;
}

export interface BuildReviewAlertEmailInput {
  ownerName: string | null;
  locationName: string;
  reviews: ReviewAlertItem[];
  totalCount: number;
  locationId: string;
}

export interface BuiltEmail {
  subject: string;
  html: string;
}

const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

function greetingFor(name: string | null): string {
  return name !== null && name.trim() !== ""
    ? `Hello ${escapeHtml(name.trim())},`
    : "Hello,";
}

function renderStars(rating: number | null): string {
  const r = Math.max(1, Math.min(5, Math.round(rating ?? 0)));
  return "★".repeat(r) + "☆".repeat(5 - r);
}

function truncateComment(comment: string, maxLength = 400): string {
  if (comment.length <= maxLength) return comment;
  return `${comment.slice(0, maxLength)}…`;
}

/**
 * Filter and sort reviews according to user notification settings and 48-hour cutoff.
 */
export function selectReviewsToEmail(
  reviews: readonly ReviewAlertItem[],
  settings: ReviewAlertSettings,
  now: Date,
): SelectReviewsResult {
  const cutoffMs = now.getTime() - FORTY_EIGHT_HOURS_MS;
  const urgentEmail =
    Array.isArray(settings?.urgentReviews) &&
    settings.urgentReviews.includes("email");
  const newEmail =
    Array.isArray(settings?.newReviews) &&
    settings.newReviews.includes("email");

  const qualifying = reviews.filter((review) => {
    const reviewTime = review.reviewDate.getTime();
    if (reviewTime < cutoffMs) {
      return false;
    }

    const rating = review.starRating;
    if (rating === null || rating === undefined) {
      return false;
    }

    if (rating >= 1 && rating <= 2) {
      return urgentEmail;
    }

    if (rating >= 3 && rating <= 5) {
      return newEmail;
    }

    return false;
  });

  const sorted = [...qualifying].sort((a, b) => {
    const ratingA = a.starRating ?? 0;
    const ratingB = b.starRating ?? 0;
    if (ratingA !== ratingB) {
      return ratingA - ratingB;
    }
    return b.reviewDate.getTime() - a.reviewDate.getTime();
  });

  return {
    reviews: sorted.slice(0, 5),
    totalCount: sorted.length,
  };
}

/**
 * Build branded review alert notification email.
 */
export function buildReviewAlertEmail({
  ownerName,
  locationName,
  reviews,
  totalCount,
  locationId,
}: BuildReviewAlertEmailInput): BuiltEmail {
  const hasUrgent = reviews.some(
    (r) => r.starRating !== null && r.starRating >= 1 && r.starRating <= 2,
  );

  let subject: string;
  if (hasUrgent) {
    const lowestRating = reviews[0]?.starRating ?? 1;
    subject = `New ${lowestRating}-star review for ${locationName}`;
  } else {
    subject =
      totalCount === 1
        ? `1 new review for ${locationName}`
        : `${totalCount} new reviews for ${locationName}`;
  }

  const reviewParagraphs = reviews.map((review) => {
    const stars = renderStars(review.starRating);
    const reviewer = escapeHtml(review.reviewerName?.trim() || "Anonymous");
    let content = `<strong>${stars}</strong> &ndash; <strong>${reviewer}</strong>`;
    if (review.comment && review.comment.trim() !== "") {
      const truncated = truncateComment(review.comment.trim(), 400);
      content += `<div dir="auto" style="margin-top:4px;color:#374151;">${escapeHtml(truncated)}</div>`;
    }
    return content;
  });

  const paragraphs = [
    `New customer reviews were received for <strong>${escapeHtml(locationName)}</strong> on Google:`,
    ...reviewParagraphs,
  ];

  if (totalCount > reviews.length) {
    const remaining = totalCount - reviews.length;
    paragraphs.push(`and ${remaining} more`);
  }

  const html = renderEmailLayout({
    preheader: hasUrgent
      ? `Urgent review alert for ${escapeHtml(locationName)}`
      : `New reviews received for ${escapeHtml(locationName)}`,
    title: hasUrgent ? "Urgent Review Alert" : "New Reviews",
    greeting: greetingFor(ownerName),
    paragraphs,
    cta: {
      label: "Reply now",
      url: `https://nnh.ae/dashboard/locations/${locationId}/reviews`,
    },
    footnote:
      "You received this notification based on your review alert preferences in NNH AI Studio.",
  });

  return { subject, html };
}
