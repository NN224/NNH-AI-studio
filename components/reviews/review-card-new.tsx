"use client";

import { Star, Sparkles, PenLine, Edit3, Check } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

interface ReviewCardNewProps {
  review: {
    id: string;
    locationId: string;
    reviewerName: string;
    reviewerPhotoUrl: string | null;
    starRating: number;
    comment: string | null;
    reply: string | null;
    isReplied: boolean;
    reviewDate: Date;
  };
  locationName?: string;
  selectable?: boolean;
  isSelected?: boolean;
  onSelectionChange?: (selected: boolean) => void;
  onGenerateAIReply?: (review: ReviewCardNewProps["review"]) => void;
  onWriteReply?: (review: ReviewCardNewProps["review"]) => void;
  onEditReply?: (review: ReviewCardNewProps["review"]) => void;
}

// Format relative time
function formatRelativeTime(date: Date): string {
  const now = new Date();
  const reviewDate = new Date(date);
  const diffInMs = now.getTime() - reviewDate.getTime();
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  if (diffInHours < 24) return `${diffInHours}h ago`;
  if (diffInDays === 0) return "Today";
  if (diffInDays === 1) return "Yesterday";
  if (diffInDays < 7) return `${diffInDays}d ago`;
  if (diffInDays < 30) return `${Math.floor(diffInDays / 7)}w ago`;
  if (diffInDays < 365) return `${Math.floor(diffInDays / 30)}mo ago`;
  return `${Math.floor(diffInDays / 365)}y ago`;
}

export function ReviewCardNew({
  review,
  locationName,
  selectable = false,
  isSelected = false,
  onSelectionChange,
  onGenerateAIReply,
  onWriteReply,
  onEditReply,
}: ReviewCardNewProps) {
  const initials = review.reviewerName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const isNegative = review.starRating < 3;
  const isUrgent = isNegative && !review.isReplied;

  const handleCardClick = () => {
    if (selectable && onSelectionChange) {
      onSelectionChange(!isSelected);
    }
  };

  return (
    <Card
      className={cn(
        "relative transition-all",
        isUrgent && "border-red-500/30",
        selectable && "cursor-pointer hover:border-primary/50",
        isSelected && "border-primary bg-primary/5 ring-1 ring-primary/30"
      )}
      onClick={selectable ? handleCardClick : undefined}
    >
      <CardContent className="p-4 sm:p-6">
        {/* Selection Checkbox */}
        {selectable && (
          <div
            className="absolute top-3 left-3 z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <Checkbox
              checked={isSelected}
              onCheckedChange={(checked) => onSelectionChange?.(checked as boolean)}
              className={cn(
                "h-5 w-5 border-2",
                isSelected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-zinc-600 bg-zinc-900"
              )}
            />
          </div>
        )}

        {/* Urgent Badge */}
        {isUrgent && !selectable && (
          <Badge
            variant="destructive"
            className="absolute top-3 right-3 gap-1 text-xs font-semibold"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500"></span>
            </span>
            URGENT
          </Badge>
        )}

        {/* Header: Avatar, Name, Stars, Time */}
        <div className={cn("flex items-start gap-3 mb-3", selectable && "ml-7")}>
          <Avatar className="h-10 w-10 sm:h-12 sm:w-12">
            <AvatarImage
              src={review.reviewerPhotoUrl ?? undefined}
              alt={review.reviewerName}
              onError={(e) => {
                // Hide image on error, fallback will show
                e.currentTarget.style.display = 'none';
              }}
            />
            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white font-semibold">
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
                  {formatRelativeTime(review.reviewDate)}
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
                        ? "fill-yellow-400 text-yellow-400"
                        : "fill-muted text-muted"
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Comment Text */}
        <div className="mb-4">
          {review.comment ? (
            <p className="text-sm leading-relaxed text-foreground">
              {review.comment}
            </p>
          ) : (
            <p className="text-sm italic text-muted-foreground">
              No comment provided
            </p>
          )}
        </div>

        {/* Existing Reply Display */}
        {review.reply && (
          <div className="mb-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/30 p-3">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1">
              Your Reply
            </p>
            <p className="text-sm text-foreground">
              {review.reply}
            </p>
          </div>
        )}

        {/* Location Name (if provided) */}
        {locationName && (
          <div className="text-xs text-muted-foreground mb-3">
            📍 {locationName}
          </div>
        )}

        {/* Action Buttons */}
        {!review.isReplied ? (
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              onClick={() => onGenerateAIReply?.(review)}
              className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-md hover:shadow-lg transition-all gap-2"
            >
              <Sparkles className="h-4 w-4" />
              Generate AI Reply
            </Button>
            <Button
              onClick={() => onWriteReply?.(review)}
              variant="outline"
              className="flex-1 gap-2"
            >
              <PenLine className="h-4 w-4" />
              Write Reply
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
              <div className="h-2 w-2 rounded-full bg-green-600 dark:bg-green-400"></div>
              <span className="text-sm font-medium">Replied</span>
            </div>
            <Button
              onClick={() => onEditReply?.(review)}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Reply
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
