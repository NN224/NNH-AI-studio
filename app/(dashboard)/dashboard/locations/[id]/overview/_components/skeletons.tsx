import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

/**
 * Skeleton Loaders for Overview Dashboard
 * Matches target layout: Header, then queue + aside (same frame as the loaded page)
 */

function HeaderSkeleton(): React.JSX.Element {
  return (
    <Card
      size="compact"
      className="gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="flex items-center gap-4">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="size-14 rounded-full" />
      </div>
    </Card>
  );
}

function PriorityCardSkeleton(): React.JSX.Element {
  return (
    <Card size="compact" className="flex-row items-center gap-3 px-4 py-3">
      <Skeleton className="h-4 w-4 flex-shrink-0" />
      <Skeleton className="h-4 w-28" />
      <div className="flex-1 h-1.5 bg-ui-3 rounded-full overflow-hidden">
        <Skeleton className="h-full w-3/4 rounded-full" />
      </div>
      <Skeleton className="h-4 w-10" />
      <Skeleton className="h-4 w-12" />
    </Card>
  );
}

function HowYoureDoingSkeleton(): React.JSX.Element {
  return (
    <Card size="compact" className="gap-4 p-5">
      <Skeleton className="h-3 w-24" />
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={`metric-${i}`} className="flex items-center justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-12" />
        </div>
      ))}
    </Card>
  );
}

export function SearchTermsSkeleton(): React.JSX.Element {
  return (
    <Card size="compact" className="gap-4 p-5">
      <Skeleton className="h-3 w-28" />
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={`term-${i}`} className="space-y-1">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </Card>
  );
}

function TodayActionSkeleton(): React.JSX.Element {
  return (
    <Card size="compact" className="gap-4 p-5 lg:p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="space-y-1">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
        <Skeleton className="h-8 w-28 rounded-lg" />
      </div>
      <div className="space-y-3 pt-2">
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
    </Card>
  );
}

function MorePrioritiesSkeleton(): React.JSX.Element {
  return (
    <Card size="compact" className="p-5 lg:p-6">
      <div className="flex items-center gap-2 mb-4">
        <Skeleton className="h-4 w-4" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={`suggestion-${i}`}
            className="flex items-center gap-3 p-3 rounded-xl bg-ui-3/30"
          >
            <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function OverviewLoading(): React.JSX.Element {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-10">
      <HeaderSkeleton />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <Skeleton className="h-6 w-40" />
          <PriorityCardSkeleton />
          <TodayActionSkeleton />
          <MorePrioritiesSkeleton />
        </div>
        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <HowYoureDoingSkeleton />
          <SearchTermsSkeleton />
        </aside>
      </div>
    </div>
  );
}
