"use client";

import type React from "react";
import { Card } from "@/components/ui/card";
import { StarRating } from "@/components/ui/star-rating";
import { useTranslations } from "next-intl";

interface ReviewContextCardProps {
  review: {
    reviewerName: string;
    starRating: number;
    comment: string | null;
  };
  locationName: string;
}

export function ReviewContextCard({
  review,
  locationName,
}: ReviewContextCardProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  return (
    <Card size="compact" className="p-4">
      <div className="mb-2 flex items-start justify-between gap-4">
        <div>
          <p className="font-semibold">{review.reviewerName}</p>
          <p className="text-xs text-muted-foreground">{locationName}</p>
        </div>
        <StarRating rating={review.starRating} size="sm" />
      </div>
      <p dir="auto" className="text-sm text-muted-foreground">
        {(review.comment ?? "").trim() !== ""
          ? review.comment
          : t("no_review_comment")}
      </p>
    </Card>
  );
}
