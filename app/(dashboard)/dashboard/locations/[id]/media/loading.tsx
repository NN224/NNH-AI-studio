import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

const SKELETON_COUNT = 12;

/**
 * Loading state for the Media gallery page
 */
export default function MediaLoading(): React.JSX.Element {
  return (
    <div className="p-6 pb-24 space-y-6 max-w-7xl mx-auto">
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-zinc-800/60">
        <div className="flex items-center gap-3">
          <Skeleton className="h-11 w-11 rounded-xl bg-zinc-900 shrink-0" />
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-36 bg-zinc-900" />
              <Skeleton className="h-5 w-16 rounded-full bg-zinc-900" />
            </div>
            <Skeleton className="h-3.5 w-56 bg-zinc-900" />
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <Skeleton className="h-9 w-32 rounded-lg bg-zinc-900" />
          <Skeleton className="h-9 w-32 rounded-lg bg-zinc-900" />
        </div>
      </div>

      {/* Filter chips skeleton */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-8 w-24 rounded-full bg-zinc-900 shrink-0"
          />
        ))}
      </div>

      {/* Media grid skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
        {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
          <Card
            key={i}
            className="aspect-square bg-zinc-900 border-zinc-800/80 overflow-hidden"
          >
            <Skeleton className="h-full w-full bg-zinc-800/40 rounded-none" />
          </Card>
        ))}
      </div>
    </div>
  );
}
