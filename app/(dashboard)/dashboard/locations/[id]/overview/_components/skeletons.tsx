import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Skeleton Loaders for Overview Dashboard
 * Matches layout: header → NarrativeHero → CompactProfileHealth → MetricsStrip → SmartSuggestions + LocationInfo → CTA
 */

const CARD = "border border-orange-500 bg-zinc-900/50 rounded-2xl";

function HeaderSkeleton(): React.JSX.Element {
  return (
    <div className="py-1 px-2">
      <Skeleton className="h-4 w-24" />
    </div>
  );
}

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

function LocationInfoSkeleton(): React.JSX.Element {
  return (
    <div className={cn(CARD, "overflow-hidden")}>
      <Skeleton className="h-20 lg:h-24 w-full" />
      <div className="p-4 space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-full rounded-lg mt-3" />
      </div>
    </div>
  );
}

function AssistantCTASkeleton(): React.JSX.Element {
  return (
    <div className="flex items-center gap-4 p-4 rounded-xl border border-orange-500 bg-zinc-900/30">
      <Skeleton className="h-12 w-12 rounded-xl shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-48" />
      </div>
      <Skeleton className="h-5 w-5 shrink-0" />
    </div>
  );
}

export function OverviewLoading(): React.JSX.Element {
  return (
    <div className="flex flex-col h-full overflow-hidden bg-mesh">
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col gap-4 p-4 lg:p-6 overflow-auto scrollbar-thin">
          <HeaderSkeleton />
          <NarrativeHeroSkeleton />
          <CompactProfileHealthSkeleton />
          <MetricsStripSkeleton />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <SmartSuggestionsSkeleton />
            </div>
            <LocationInfoSkeleton />
          </div>
          <AssistantCTASkeleton />
        </div>

        {/* Sidebar */}
        <aside className="hidden lg:flex lg:w-96 flex-col border-l border-border bg-card overflow-auto">
          <div className="p-4 space-y-4">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </aside>
      </div>
    </div>
  );
}
