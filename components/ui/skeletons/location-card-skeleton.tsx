/**
 * Location Card Skeleton
 * Professional loading state for location cards on map/list
 */

import { cn } from "@/lib/utils";

interface LocationCardSkeletonProps {
  count?: number;
  className?: string;
}

export function LocationCardSkeleton({
  count = 3,
  className,
}: LocationCardSkeletonProps) {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={cn(
            "rounded-lg border border-white/10 bg-white/5 overflow-hidden",
            className,
          )}
        >
          {/* Cover Image */}
          <div className="h-32 w-full bg-gradient-to-r from-white/10 to-white/5 animate-pulse" />

          <div className="p-4 space-y-4">
            {/* Logo + Name */}
            <div className="flex items-start gap-3">
              <div className="h-12 w-12 rounded-lg bg-white/10 animate-pulse flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-5 w-40 bg-white/10 rounded animate-pulse" />
                <div className="h-3 w-32 bg-white/10 rounded animate-pulse" />
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-1">
                  <div className="h-6 w-full bg-white/10 rounded animate-pulse" />
                  <div className="h-3 w-3/4 bg-white/10 rounded animate-pulse mx-auto" />
                </div>
              ))}
            </div>

            {/* Action Button */}
            <div className="h-9 w-full bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      ))}
    </>
  );
}
