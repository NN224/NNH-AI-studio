import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

// Skeleton counts - match actual UI for smooth transition
const STATS_CARD_COUNT = 4;
const CHAT_MESSAGE_COUNT = 3; // AI → User → AI pattern

/**
 * Loading state for the Overview page
 *
 * Shows skeleton UI while data is being fetched server-side.
 * Matches the layout of the actual page for smooth transition.
 *
 * Note: This skeleton assumes the "returning user" layout (most common case).
 * New users will see EmptyStateOnboarding instead, which loads quickly
 * since it has minimal data requirements.
 */
export default function OverviewLoading() {
  return (
    <div className="h-full flex flex-col lg:flex-row gap-6 p-4 lg:p-6 overflow-hidden">
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col gap-6 min-w-0">
        {/* Daily Brief Skeleton */}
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
          <CardContent>
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </CardContent>
        </Card>

        {/* Stats Overview Skeleton */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: STATS_CARD_COUNT }).map((_, i) => (
            <Card key={i} className="p-4">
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

        {/* Chat Interface Skeleton */}
        <Card className="flex-1 min-h-[400px] border-brand/20 bg-gradient-to-br from-surface-dark to-zinc-900/50">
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
              {Array.from({ length: CHAT_MESSAGE_COUNT }).map((_, i) => (
                <div
                  key={i}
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
      </div>

      {/* Sidebar Skeleton - matches overview-client.tsx sidebar width */}
      <aside className="hidden lg:flex w-full md:max-w-sm lg:max-w-md flex-col gap-4 shrink-0 overflow-y-auto">
        {/* Action Items Skeleton */}
        <Card className="p-4">
          <div className="space-y-3">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
        </Card>

        {/* AI Learning Skeleton */}
        <Card className="border-violet-500/20 bg-gradient-to-br from-violet-950/20 to-purple-950/20 p-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Skeleton className="size-8 rounded-lg" />
              <Skeleton className="h-5 w-32" />
            </div>
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-2 w-full rounded" />
          </div>
        </Card>

        {/* Notification Settings Skeleton */}
        <Card className="p-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Skeleton className="size-8 rounded-lg" />
              <Skeleton className="h-5 w-36" />
            </div>
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </Card>
      </aside>
    </div>
  );
}
