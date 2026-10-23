import type React from "react";
import { Card } from "@/components/ui/card";

export function LocationsSkeleton(): React.ReactElement {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Card
          key={i}
          size="compact"
          className="relative overflow-hidden p-5"
        >
          {/* Status indicator skeleton */}
          <div className="absolute right-4 top-4 flex items-center gap-2">
            <div className="h-2 w-2 animate-pulse rounded-full bg-ui-4" />
            <div className="h-3 w-12 animate-pulse rounded bg-ui-3" />
          </div>

          {/* Category badge skeleton */}
          <div className="mb-3">
            <div className="h-5 w-24 animate-pulse rounded-md bg-ui-3" />
          </div>

          {/* Title skeleton */}
          <div className="mb-2 h-6 w-3/4 animate-pulse rounded bg-ui-3" />

          {/* Store code skeleton */}
          <div className="mb-3 h-3 w-20 animate-pulse rounded bg-ui-3/50" />

          {/* Address skeleton */}
          <div className="mb-4 flex items-start gap-2">
            <div className="h-4 w-4 animate-pulse rounded bg-ui-3" />
            <div className="flex-1 space-y-1">
              <div className="h-3 w-full animate-pulse rounded bg-ui-3/70" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-ui-3/50" />
            </div>
          </div>

          {/* Stats row skeleton */}
          <div className="mb-4 flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="h-4 w-4 animate-pulse rounded bg-ui-3" />
              <div className="h-4 w-8 animate-pulse rounded bg-ui-3" />
            </div>
            <div className="h-4 w-px bg-ui-12/10" />
            <div className="h-4 w-20 animate-pulse rounded bg-ui-3" />
          </div>

          {/* Actions skeleton */}
          <div className="flex items-center justify-between border-t border-ui-12/5 pt-4">
            <div className="h-4 w-20 animate-pulse rounded bg-ui-3" />
            <div className="flex gap-2">
              <div className="h-8 w-16 animate-pulse rounded bg-ui-3" />
              <div className="h-8 w-8 animate-pulse rounded bg-ui-3" />
            </div>
          </div>

          {/* Shimmer overlay */}
          <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-ui-12/5 to-transparent" />
        </Card>
      ))}
    </div>
  );
}
