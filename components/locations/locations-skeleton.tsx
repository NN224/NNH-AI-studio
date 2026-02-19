import type React from "react";

export function LocationsSkeleton(): React.ReactElement {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="relative overflow-hidden rounded-xl border border-orange-500 bg-zinc-900/50 p-5"
        >
          {/* Status indicator skeleton */}
          <div className="absolute right-4 top-4 flex items-center gap-2">
            <div className="h-2 w-2 animate-pulse rounded-full bg-zinc-700" />
            <div className="h-3 w-12 animate-pulse rounded bg-zinc-800" />
          </div>

          {/* Category badge skeleton */}
          <div className="mb-3">
            <div className="h-5 w-24 animate-pulse rounded-md bg-zinc-800" />
          </div>

          {/* Title skeleton */}
          <div className="mb-2 h-6 w-3/4 animate-pulse rounded bg-zinc-800" />

          {/* Store code skeleton */}
          <div className="mb-3 h-3 w-20 animate-pulse rounded bg-zinc-800/50" />

          {/* Address skeleton */}
          <div className="mb-4 flex items-start gap-2">
            <div className="h-4 w-4 animate-pulse rounded bg-zinc-800" />
            <div className="flex-1 space-y-1">
              <div className="h-3 w-full animate-pulse rounded bg-zinc-800/70" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-zinc-800/50" />
            </div>
          </div>

          {/* Stats row skeleton */}
          <div className="mb-4 flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="h-4 w-4 animate-pulse rounded bg-zinc-800" />
              <div className="h-4 w-8 animate-pulse rounded bg-zinc-800" />
            </div>
            <div className="h-4 w-px bg-white/10" />
            <div className="h-4 w-20 animate-pulse rounded bg-zinc-800" />
          </div>

          {/* Actions skeleton */}
          <div className="flex items-center justify-between border-t border-white/5 pt-4">
            <div className="h-4 w-20 animate-pulse rounded bg-zinc-800" />
            <div className="flex gap-2">
              <div className="h-8 w-16 animate-pulse rounded bg-zinc-800" />
              <div className="h-8 w-8 animate-pulse rounded bg-zinc-800" />
            </div>
          </div>

          {/* Shimmer overlay */}
          <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
        </div>
      ))}
    </div>
  );
}
