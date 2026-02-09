import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Skeleton Loaders for Overview Dashboard
 * Matches the new health-first layout structure
 */

const CARD = "border border-white/10 bg-zinc-900/50 rounded-2xl";

function HeroSkeleton(): React.JSX.Element {
  return (
    <div className={cn(CARD, "p-5 lg:p-6")}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-4">
          <Skeleton className="h-7 w-28 rounded-full" />
          <Skeleton className="h-6 w-64" />
          <div className="flex items-center gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={`hero-metric-${i}`} className="flex items-center gap-3">
                <Skeleton className="w-12 h-12 rounded-xl" />
                <div className="space-y-1.5">
                  <Skeleton className="h-6 w-14" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <Skeleton className="w-28 h-28 lg:w-32 lg:h-32 rounded-full flex-shrink-0" />
      </div>
    </div>
  );
}

function ProfileHealthSkeleton(): React.JSX.Element {
  return (
    <div className={cn(CARD, "p-5 lg:p-6 space-y-4")}>
      <Skeleton className="h-5 w-32" />
      <div className="flex items-center gap-4">
        <Skeleton className="w-[100px] h-[100px] rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-3 w-3/4" />
        </div>
      </div>
      <div className="space-y-1.5 pt-3 border-t border-white/5">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    </div>
  );
}

function PriorityActionsSkeleton(): React.JSX.Element {
  return (
    <div className={cn(CARD, "p-5 lg:p-6 space-y-3")}>
      <div className="flex justify-between">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-12" />
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={`action-${i}`} className="flex items-center gap-3 p-3 rounded-xl bg-zinc-800/30">
          <Skeleton className="w-8 h-8 rounded-lg" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

function WeeklyComparisonSkeleton(): React.JSX.Element {
  return (
    <div className={cn(CARD, "p-5 lg:p-6 space-y-4")}>
      <div className="flex justify-between">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={`comp-${i}`} className="bg-zinc-800/50 rounded-xl p-4 space-y-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-6 w-12" />
            <Skeleton className="h-1.5 w-full rounded-full" />
            <Skeleton className="h-1.5 w-3/4 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function InteractionsSkeleton(): React.JSX.Element {
  return (
    <div className={cn(CARD, "p-5 lg:p-6 space-y-4")}>
      <div className="flex justify-between">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-20" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={`int-${i}`} className="text-center p-4 bg-zinc-800/30 rounded-xl space-y-2">
            <Skeleton className="w-12 h-12 rounded-xl mx-auto" />
            <Skeleton className="h-6 w-10 mx-auto" />
            <Skeleton className="h-3 w-16 mx-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

function LocationInfoSkeleton(): React.JSX.Element {
  return (
    <div className={cn(CARD, "overflow-hidden")}>
      <Skeleton className="h-24 w-full" />
      <div className="p-4 space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-full rounded-lg mt-3" />
      </div>
    </div>
  );
}

export function OverviewLoading(): React.JSX.Element {
  return (
    <div className="flex flex-col h-full overflow-hidden bg-mesh">
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col gap-5 p-4 lg:p-6 overflow-auto scrollbar-thin">
          {/* Row 1: Hero + Profile */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
            <div className="lg:col-span-2"><HeroSkeleton /></div>
            <ProfileHealthSkeleton />
          </div>
          {/* Row 2: Priority + Weekly */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
            <PriorityActionsSkeleton />
            <div className="lg:col-span-2"><WeeklyComparisonSkeleton /></div>
          </div>
          {/* Row 3: Interactions + Location */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
            <div className="lg:col-span-2"><InteractionsSkeleton /></div>
            <LocationInfoSkeleton />
          </div>
          {/* CTA */}
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>

        {/* Sidebar */}
        <aside className="hidden lg:flex lg:w-96 flex-col border-l border-white/5 bg-zinc-950/20 overflow-auto">
          <div className="p-4 space-y-4">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </aside>
      </div>
    </div>
  );
}
