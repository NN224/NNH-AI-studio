import { Skeleton } from "@/components/ui/skeleton";

/**
 * Loading skeleton for Reviews inbox page — shown by Suspense while server fetches data
 */
export default function ReviewsLoading(): React.JSX.Element {
  return (
    <div className="p-4 space-y-3">
      {/* Summary Bar Skeleton */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 p-3.5 bg-zinc-900/40 border border-border rounded-xl">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 pe-3 border-e border-border">
            <Skeleton className="h-4 w-4 rounded-full" />
            <Skeleton className="h-5 w-8" />
            <Skeleton className="h-4 w-20" />
          </div>
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-4 w-32" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-8 w-24 rounded-md" />
          <Skeleton className="h-8 w-28 rounded-md" />
          <Skeleton className="h-8 w-24 rounded-md" />
        </div>
      </div>

      {/* Reviews List & Toolbar Skeleton */}
      <div className="bg-zinc-900/30 border border-border rounded-xl overflow-hidden">
        {/* Toolbar Skeleton */}
        <div className="px-4 py-3 border-b border-border flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-7 w-48 rounded-lg" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-16 rounded-md" />
            <Skeleton className="h-8 w-36 sm:w-44 rounded-lg" />
            <Skeleton className="h-8 w-[140px] rounded-md" />
          </div>
        </div>

        {/* Review Cards Skeleton */}
        <div className="divide-y divide-border">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-7 w-20 rounded-md" />
                </div>
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
