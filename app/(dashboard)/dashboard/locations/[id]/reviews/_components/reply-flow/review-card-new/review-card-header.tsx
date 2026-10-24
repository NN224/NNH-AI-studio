"use client";

import type { JSX } from "react";
import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import {
  formatRelativeTime,
  type ReviewCardReview,
} from "./review-card-helpers";

interface ReviewCardHeaderProps {
  review: ReviewCardReview;
  initials: string;
}

export function ReviewCardHeader({
  review,
  initials,
}: ReviewCardHeaderProps): JSX.Element {
  const t = useTranslations("review_card");

  return (
    <>
      <Avatar className="h-10 w-10 sm:h-12 sm:w-12">
        <AvatarImage
          src={review.reviewerPhotoUrl ?? undefined}
          alt={review.reviewerName}
          onError={(e) => {
            // Hide image on error, fallback will show
            e.currentTarget.style.display = "none";
          }}
        />
        <AvatarFallback className="bg-gradient-to-br from-info-bg to-purple-600 text-ui-12 font-semibold">
          {initials}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-sm sm:text-base truncate">
              {review.reviewerName}
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              {formatRelativeTime(review.reviewDate, t)}
            </p>
          </div>

          {/* Star Rating */}
          <div className="flex items-center gap-0.5 shrink-0">
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                className={cn(
                  "h-4 w-4",
                  i < review.starRating
                    ? "fill-warning-bg text-warning"
                    : "fill-muted text-muted",
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
