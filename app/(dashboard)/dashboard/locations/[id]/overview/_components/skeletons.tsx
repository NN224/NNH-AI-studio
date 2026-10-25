import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

/** Skeletons for the Overview hub: same frame as the loaded page (header, then six cards). */

export function SummarySkeleton(): React.JSX.Element {
  return <Skeleton className="h-4 w-36" />;
}

function HeaderSkeleton(): React.JSX.Element {
  return (
    <Card size="compact" className="gap-0 overflow-hidden p-0">
      <Skeleton className="h-28 rounded-none sm:h-36" />
      <div className="flex flex-col gap-4 p-6 pt-12 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="flex items-center gap-4">
          <SummarySkeleton />
          <Skeleton className="size-14 rounded-full" />
        </div>
      </div>
    </Card>
  );
}

export function PerformanceCardSkeleton(): React.JSX.Element {
  return <CardSkeleton rows={4} />;
}

function CardSkeleton({ rows = 3 }: { rows?: number }): React.JSX.Element {
  return (
    <Card size="compact" className="h-full gap-4 p-5">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <Skeleton className="h-5 w-3/4" />
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={`row-${i}`} className="h-4 w-full" />
        ))}
      </div>
      <Skeleton className="mt-auto h-9 w-full" />
    </Card>
  );
}

export function OverviewLoading(): React.JSX.Element {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-10">
      <HeaderSkeleton />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <CardSkeleton key={`card-${i}`} />
        ))}
      </div>
    </div>
  );
}
