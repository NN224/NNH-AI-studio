"use client";

import type React from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getReviewGeneratorStarLabel } from "@/lib/review-generator-ui";

interface StarRatingProps {
  stars: number;
  hoveredStar: number;
  label: string;
  locale: "en" | "ar";
  onStarsChange: (stars: number) => void;
  onHoverStar: (star: number) => void;
}

export function StarRating({
  stars,
  hoveredStar,
  label,
  locale,
  onStarsChange,
  onHoverStar,
}: StarRatingProps): React.ReactElement {
  return (
    <div>
      <label className="block text-sm font-medium text-ui-8 mb-3">
        {label}
      </label>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((s) => (
          <Button
            key={s}
            onClick={() => onStarsChange(s)}
            onMouseEnter={() => onHoverStar(s)}
            onMouseLeave={() => onHoverStar(0)}
            variant="ghost"
            size="icon-lg"
            aria-label={`${s} ${getReviewGeneratorStarLabel(s, locale)}`}
          >
            <Star
              className={`size-8 ${
                s <= (hoveredStar || stars)
                  ? "fill-yellow-400 text-yellow-400"
                  : "fill-ui-4 text-ui-4"
              } transition-colors`}
            />
          </Button>
        ))}
        <span className="ml-3 text-sm text-ui-7">
          {stars} {getReviewGeneratorStarLabel(stars, locale)}
        </span>
      </div>
    </div>
  );
}
