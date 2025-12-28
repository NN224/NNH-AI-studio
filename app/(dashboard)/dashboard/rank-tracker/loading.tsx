// app/(dashboard)/dashboard/rank-tracker/loading.tsx
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles } from "lucide-react";

export default function SEORankingsLoading() {
  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] overflow-hidden">
      {/* Header Section */}
      <div className="shrink-0 space-y-4 pb-4">
        {/* Title Row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-orange-400" />
              SEO Rankings
            </h1>
            <p className="text-sm text-zinc-400">
              Track your Google search positions across all locations
            </p>
          </div>
          <Skeleton className="h-10 w-32 bg-zinc-800" />
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-16 rounded-lg bg-zinc-800" />
          ))}
        </div>

        {/* Filters Row */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Skeleton className="h-10 flex-1 bg-zinc-800" />
          <Skeleton className="h-10 w-[200px] bg-zinc-800" />
          <Skeleton className="h-10 w-24 bg-zinc-800" />
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <div className="h-full rounded-xl border border-zinc-800 bg-zinc-900/30">
          {/* Table Header Skeleton */}
          <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-zinc-900/95 border-b border-zinc-800">
            <Skeleton className="col-span-1 h-4 bg-zinc-700" />
            <Skeleton className="col-span-4 h-4 bg-zinc-700" />
            <Skeleton className="col-span-2 h-4 bg-zinc-700" />
            <Skeleton className="col-span-1 h-4 bg-zinc-700" />
            <Skeleton className="col-span-1 h-4 bg-zinc-700" />
            <Skeleton className="col-span-2 h-4 bg-zinc-700" />
            <Skeleton className="col-span-1 h-4 bg-zinc-700" />
          </div>

          {/* Table Body Skeleton */}
          <div className="divide-y divide-zinc-800/50">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="grid grid-cols-12 gap-4 px-4 py-3 items-center">
                <Skeleton className="col-span-1 h-4 w-4 rounded bg-zinc-800" />
                <div className="col-span-4 space-y-2">
                  <Skeleton className="h-4 w-3/4 bg-zinc-800" />
                  <Skeleton className="h-3 w-1/2 bg-zinc-800" />
                </div>
                <Skeleton className="col-span-2 h-6 w-20 rounded-full bg-zinc-800" />
                <Skeleton className="col-span-1 h-6 w-12 rounded bg-zinc-800 mx-auto" />
                <Skeleton className="col-span-1 h-4 w-8 bg-zinc-800 mx-auto" />
                <Skeleton className="col-span-2 h-3 w-16 bg-zinc-800" />
                <div className="col-span-1 flex justify-end gap-1">
                  <Skeleton className="h-8 w-8 rounded bg-zinc-800" />
                  <Skeleton className="h-8 w-8 rounded bg-zinc-800" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
