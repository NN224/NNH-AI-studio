import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Skeleton Loaders for Overview Components (V2 Glassmorphism)
 *
 * Used for loading states when fetching/refreshing data
 */

const GLASS_CLASSES =
  "border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl shadow-xl";

function DailyBriefSkeleton(): React.JSX.Element {
  return (
    <div className={cn(GLASS_CLASSES, "p-6 space-y-6")}>
      <div className="flex items-center gap-3">
        <Skeleton className="size-12 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
    </div>
  );
}

function ProfileHealthScoreSkeleton(): React.JSX.Element {
  return (
    <div className={cn(GLASS_CLASSES, "p-6 space-y-4")}>
      <div className="flex items-center justify-between pb-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-20" />
      </div>
      <div className="flex items-center gap-6">
        <Skeleton className="size-[120px] rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-3 w-3/4" />
        </div>
      </div>
      <div className="space-y-2 pt-4 border-t border-white/5">
        <Skeleton className="h-3 w-32" />
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </div>
    </div>
  );
}

function TonightsBriefSkeleton(): React.JSX.Element {
  return (
    <div className={cn(GLASS_CLASSES, "p-6 space-y-4")}>
      <div className="flex items-center justify-between pb-2">
        <div className="flex items-center gap-2">
          <Skeleton className="size-8 rounded-lg" />
          <Skeleton className="h-5 w-32" />
        </div>
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={`brief-stat-${i}`}
            className="p-3 rounded-xl bg-zinc-900/50 border border-white/5 space-y-2"
          >
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-6 w-10" />
          </div>
        ))}
      </div>
      <Skeleton className="h-16 w-full rounded-xl" />
    </div>
  );
}

function QuickActionsSkeleton(): React.JSX.Element {
  return (
    <div className={cn(GLASS_CLASSES, "p-3")}>
      <div className="flex items-center gap-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={`quick-action-${i}`}
            className="flex-1 flex flex-col items-center gap-2 py-3 px-4 rounded-xl bg-white/5"
          >
            <Skeleton className="size-5 rounded" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ChatSkeleton(): React.JSX.Element {
  return (
    <div className={cn(GLASS_CLASSES, "flex-1 flex flex-col min-h-[500px]")}>
      <div className="p-4 border-b border-white/5">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      </div>
      <div className="flex-1 p-4 space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={`chat-skeleton-${i}`}
            className={cn(
              "flex gap-3",
              i % 2 === 0 ? "flex-row" : "flex-row-reverse",
            )}
          >
            <Skeleton className="size-8 rounded-full" />
            <Skeleton
              className={cn(
                "h-16 rounded-2xl",
                i % 2 === 0 ? "w-3/4" : "w-1/2",
              )}
            />
          </div>
        ))}
      </div>
      <div className="p-4 border-t border-white/5 bg-zinc-900/20">
        <Skeleton className="h-[60px] w-full rounded-xl" />
      </div>
    </div>
  );
}

export function OverviewLoading(): React.JSX.Element {
  return (
    <div className="flex flex-col h-full overflow-hidden bg-mesh">
      <div className="flex-1 flex overflow-hidden">
        {/* Main Content Skeleton */}
        <div className="flex-1 flex flex-col gap-6 p-4 lg:p-6 overflow-auto scrollbar-thin">
          <DailyBriefSkeleton />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ProfileHealthScoreSkeleton />
            <TonightsBriefSkeleton />
          </div>
          <QuickActionsSkeleton />
          <ChatSkeleton />
        </div>

        {/* Sidebar Skeleton (Desktop only) */}
        <aside className="hidden lg:flex lg:w-96 flex-col border-l border-white/5 bg-zinc-950/20 backdrop-blur-sm overflow-auto scrollbar-thin">
          <div className="p-4 border-b border-white/5">
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
          <div className="p-4 space-y-4">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </aside>
      </div>
    </div>
  );
}
