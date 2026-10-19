import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Skeleton Loaders for Overview Dashboard
 * Matches target layout: NarrativeHero → CompactProfileHealth → MetricsStrip → TodayAction → SmartSuggestions
 */

const CARD = "border border-white/5 bg-zinc-900/40 rounded-2xl";

function NarrativeHeroSkeleton(): React.JSX.Element {
  return (
    <div className={cn(CARD, "p-5 lg:p-6")}>
      <div className="flex items-center gap-2 mb-3">
        <Skeleton className="h-2 w-2 rounded-full" />
        <Skeleton className="h-4 w-20" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-5 w-full max-w-md" />
        <Skeleton className="h-5 w-full max-w-lg" />
      </div>
      <div className="flex items-center gap-3 mt-4">
        <Skeleton className="h-8 w-24 rounded-full" />
        <Skeleton className="h-8 w-16 rounded-full" />
      </div>
    </div>
  );
}

function CompactProfileHealthSkeleton(): React.JSX.Element {
  return (
    <div className={cn(CARD, "px-4 py-3 flex items-center gap-3")}>
      <Skeleton className="h-4 w-4 flex-shrink-0" />
      <Skeleton className="h-4 w-28" />
      <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <Skeleton className="h-full w-3/4 rounded-full" />
      </div>
      <Skeleton className="h-4 w-10" />
      <Skeleton className="h-4 w-12" />
    </div>
  );
}

function MetricsStripSkeleton(): React.JSX.Element {
  return (
    <div className="space-y-2">
      <Skeleton className="h-4 w-40 mb-2" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 lg:gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={`metric-${i}`}
            className="bg-zinc-800/40 border border-white/5 rounded-xl p-3 lg:p-4 space-y-2"
          >
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-7 w-14" />
          </div>
        ))}
      </div>
    </div>
  );
}

function TodayActionSkeleton(): React.JSX.Element {
  return (
    <div className={cn(CARD, "p-5 lg:p-6 space-y-4")}>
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
    </div>
  );
}

function SmartSuggestionsSkeleton(): React.JSX.Element {
  return (
    <div className={cn(CARD, "p-5 lg:p-6")}>
      <div className="flex items-center gap-2 mb-4">
        <Skeleton className="h-4 w-4" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={`suggestion-${i}`}
            className="flex items-center gap-3 p-3 rounded-xl bg-zinc-800/30"
          >
            <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function OverviewLoading(): React.JSX.Element {
  return (
    <div className="flex flex-col h-full overflow-hidden bg-mesh">
      <div className="flex-1 flex flex-col gap-4 p-4 lg:p-6 overflow-auto scrollbar-thin max-w-7xl mx-auto w-full">
        <NarrativeHeroSkeleton />
        <CompactProfileHealthSkeleton />
        <MetricsStripSkeleton />
        <TodayActionSkeleton />
        <SmartSuggestionsSkeleton />
      </div>
    </div>
  );
}
