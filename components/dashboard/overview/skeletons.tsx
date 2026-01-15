import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton Loaders for Overview Components
 *
 * Used for loading states when fetching/refreshing data
 */

// Constants for skeleton counts (type-safe, prevents accidental changes)
const SKELETON_COUNTS = {
  STATS_CARDS: 4,
  ACTION_ITEMS: 2,
  LEARNING_BADGES: 4,
  NOTIFICATION_SETTINGS: 3,
  CHAT_MESSAGES: 3,
} as const;

export function DailyBriefSkeleton() {
  return (
    <Card className="border-orange-500/20 bg-gradient-to-br from-orange-500/5 to-yellow-500/5">
      <CardHeader>
        <div className="flex items-center gap-3">
          <Skeleton className="size-12 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-20 w-full rounded-lg" />
        </div>
      </CardContent>
    </Card>
  );
}

export function StatsOverviewSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: SKELETON_COUNTS.STATS_CARDS }).map((_, i) => (
        <Card key={`stat-skeleton-${i}`} className="p-4">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="size-12 rounded-lg" />
          </div>
        </Card>
      ))}
    </div>
  );
}

export function ActionItemsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Skeleton className="size-5 rounded" />
        <Skeleton className="h-5 w-32" />
      </div>
      {Array.from({ length: SKELETON_COUNTS.ACTION_ITEMS }).map((_, i) => (
        <Card key={`action-skeleton-${i}`} className="border-blue-500/20">
          <CardHeader>
            <div className="flex items-start gap-3">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Skeleton className="h-20 w-full rounded-lg" />
          </CardContent>
          <div className="p-4 pt-0 flex justify-between">
            <div className="flex gap-2">
              <Skeleton className="h-8 w-16 rounded" />
              <Skeleton className="h-8 w-16 rounded" />
            </div>
            <Skeleton className="h-8 w-20 rounded" />
          </div>
        </Card>
      ))}
    </div>
  );
}

export function AILearningSkeleton() {
  return (
    <Card className="border-violet-500/20 bg-gradient-to-br from-violet-950/20 to-purple-950/20">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Skeleton className="size-8 rounded-lg" />
          <Skeleton className="h-5 w-32" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="p-4 rounded-lg bg-zinc-900/50">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Skeleton className="size-5 rounded" />
            <Skeleton className="h-10 w-16" />
          </div>
          <Skeleton className="h-4 w-32 mx-auto" />
        </div>
        <div className="space-y-2">
          <div className="flex justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-8" />
          </div>
          <Skeleton className="h-2 w-full rounded" />
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: SKELETON_COUNTS.LEARNING_BADGES }).map(
            (_, i) => (
              <Skeleton
                key={`badge-skeleton-${i}`}
                className="h-6 w-20 rounded-full"
              />
            ),
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function NotificationSettingsSkeleton() {
  return (
    <Card className="border-zinc-800/50 bg-zinc-900/30">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Skeleton className="size-8 rounded-lg" />
          <Skeleton className="h-5 w-36" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {Array.from({ length: SKELETON_COUNTS.NOTIFICATION_SETTINGS }).map(
          (_, i) => (
            <div
              key={`notification-skeleton-${i}`}
              className="flex items-center justify-between p-4 rounded-lg bg-zinc-800/30"
            >
              <div className="flex items-start gap-3">
                <Skeleton className="size-5 rounded" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
              <Skeleton className="h-6 w-10 rounded-full" />
            </div>
          ),
        )}
        <Skeleton className="h-10 w-full rounded mt-4" />
      </CardContent>
    </Card>
  );
}

export function ChatSkeleton() {
  return (
    <Card className="flex-1 min-h-[400px] border-[#FF8C00]/20 bg-gradient-to-br from-[#0B0B0F] to-zinc-900/50">
      <CardHeader className="border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-4">
        <div className="space-y-4">
          {Array.from({ length: SKELETON_COUNTS.CHAT_MESSAGES }).map((_, i) => (
            <div
              key={`chat-skeleton-${i}`}
              className={`flex gap-3 ${i % 2 === 0 ? "justify-start" : "justify-end"}`}
            >
              {i % 2 === 0 && <Skeleton className="size-8 rounded-full" />}
              <Skeleton
                className={`h-16 ${i % 2 === 0 ? "w-3/4" : "w-1/2"} rounded-lg`}
              />
              {i % 2 !== 0 && <Skeleton className="size-8 rounded-full" />}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
