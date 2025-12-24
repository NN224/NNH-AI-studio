/**
 * Stats Card Skeleton
 * Professional loading state for statistics cards
 */

import { cn } from "@/lib/utils";

interface StatsCardSkeletonProps {
  count?: number;
  className?: string;
  variant?: "default" | "detailed";
}

export function StatsCardSkeleton({
  count = 4,
  className,
  variant = "default",
}: StatsCardSkeletonProps) {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={cn(
            "rounded-lg border border-white/10 bg-white/5 p-6",
            className,
          )}
        >
          <div className="space-y-3">
            {/* Icon + Title */}
            <div className="flex items-center justify-between">
              <div className="h-5 w-32 bg-white/10 rounded animate-pulse" />
              <div className="h-8 w-8 bg-white/10 rounded-full animate-pulse" />
            </div>

            {/* Main Value */}
            <div className="h-8 w-20 bg-white/10 rounded animate-pulse" />

            {/* Detailed variant: trend + sparkline */}
            {variant === "detailed" && (
              <div className="space-y-2 pt-2">
                <div className="h-3 w-28 bg-white/10 rounded animate-pulse" />
                <div className="h-16 w-full bg-white/10 rounded animate-pulse" />
              </div>
            )}

            {/* Description */}
            <div className="h-3 w-full bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      ))}
    </>
  );
}
