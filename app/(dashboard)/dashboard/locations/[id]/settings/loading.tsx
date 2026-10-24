import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

/**
 * Loading state for the Location Settings page
 * Matches the real layout: Notice, Brand DNA card with 4 tab headers, Sync card, Danger zone
 */
export default function SettingsLoading(): React.JSX.Element {
  return (
    <div className="p-6 space-y-6 max-w-3xl mx-auto">
      {/* Header skeleton */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex items-start gap-3">
          <Skeleton className="h-8 w-8 rounded-lg mt-0.5" />
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
      </div>

      {/* Notice skeleton */}
      <Card size="compact">
        <Skeleton className="h-4 w-full max-w-xl" />
      </Card>

      {/* Brand DNA Card with 4 tab headers */}
      <Card size="compact" className="overflow-hidden p-0">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-16 rounded-full" />
              </div>
              <Skeleton className="h-3 w-56" />
            </div>
          </div>
          <Skeleton className="h-4 w-4" />
        </div>
        <div className="px-4 pb-4 space-y-4">
          {/* 4 tab headers */}
          <div className="grid w-full grid-cols-4 gap-1 p-1 rounded-lg bg-ui-3/50">
            <Skeleton className="h-8 rounded-md" />
            <Skeleton className="h-8 rounded-md" />
            <Skeleton className="h-8 rounded-md" />
            <Skeleton className="h-8 rounded-md" />
          </div>
          {/* Active tab content skeleton */}
          <div className="space-y-3 pt-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
        </div>
      </Card>

      {/* Notification notice skeleton */}
      <Skeleton className="h-3 w-64" />

      {/* Sync Card */}
      <Card size="compact" className="space-y-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 rounded-lg" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-60" />
          </div>
        </div>
        <div className="space-y-2 pt-1">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>
      </Card>

      {/* Danger Zone */}
      <Card
        size="compact"
        className="border-danger-border/20 bg-danger-bg/5 space-y-4"
      >
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 rounded-lg bg-danger-bg/10" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-24 bg-danger-bg/10" />
            <Skeleton className="h-3 w-48" />
          </div>
        </div>
        <Skeleton className="h-9 w-full rounded-lg border border-danger-border/30 bg-danger-bg/5" />
      </Card>
    </div>
  );
}
