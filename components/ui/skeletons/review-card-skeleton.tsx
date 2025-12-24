/**
 * Review Card Skeleton
 * Professional loading state for review cards
 */

import { cn } from "@/lib/utils";

interface ReviewCardSkeletonProps {
  count?: number;
  className?: string;
}

export function ReviewCardSkeleton({
  count = 3,
  className,
}: ReviewCardSkeletonProps) {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={cn(
            "rounded-lg border border-white/10 bg-white/5 p-4 space-y-3",
            className,
          )}
        >
          {/* Header: Avatar + Name + Date */}
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-full bg-white/10 animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-32 bg-white/10 rounded animate-pulse" />
              <div className="h-3 w-24 bg-white/10 rounded animate-pulse" />
            </div>
            {/* Rating Stars */}
            <div className="flex gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-4 w-4 bg-white/10 rounded animate-pulse"
                />
              ))}
            </div>
          </div>

          {/* Review Text */}
          <div className="space-y-2">
            <div className="h-3 w-full bg-white/10 rounded animate-pulse" />
            <div className="h-3 w-5/6 bg-white/10 rounded animate-pulse" />
            <div className="h-3 w-4/6 bg-white/10 rounded animate-pulse" />
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <div className="h-8 w-24 bg-white/10 rounded animate-pulse" />
            <div className="h-8 w-24 bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      ))}
    </>
  );
}
