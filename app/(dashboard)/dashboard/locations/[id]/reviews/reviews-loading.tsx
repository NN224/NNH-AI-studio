import type React from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function VerdictCardSkeleton(): React.JSX.Element {
  return (
    <Card size="compact" className="gap-4">
      <div className="space-y-2">
        <Skeleton className="h-6 w-24 rounded-full" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-4 w-full max-w-xl sm:w-96" />
          <Skeleton className="h-8 w-40 rounded-md" />
        </div>
        <Skeleton className="h-3.5 w-64" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-8 w-24 rounded-md" />
        <Skeleton className="h-8 w-28 rounded-md" />
        <Skeleton className="h-8 w-32 rounded-md" />
      </div>
    </Card>
  );
}

function InboxListSkeleton(): React.JSX.Element {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-7 w-48 rounded-lg" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-16 rounded-md" />
          <Skeleton className="h-8 w-36 rounded-lg sm:w-44" />
          <Skeleton className="h-8 w-[140px] rounded-md" />
        </div>
      </div>

      <div className="divide-y divide-border">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-full" />
                <div className="space-y-1">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-7 w-20 rounded-md" />
              </div>
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ))}
      </div>
    </Card>
  );
}

function SideColumnSkeleton(): React.JSX.Element {
  return (
    <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
      <Card size="compact" className="gap-2 p-5">
        <Skeleton className="h-3.5 w-16" />
        <Skeleton className="h-8 w-28" />
      </Card>
      <Card size="compact" className="gap-3 p-5">
        <Skeleton className="h-3.5 w-28" />
        <div className="space-y-2.5">
          {[5, 4, 3, 2, 1].map((star) => (
            <div key={star} className="flex items-center gap-3">
              <Skeleton className="h-3.5 w-8" />
              <Skeleton className="h-1.5 flex-1 rounded-full" />
              <Skeleton className="h-3.5 w-8" />
            </div>
          ))}
        </div>
      </Card>
      <Card size="compact" className="gap-3 p-5">
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-1.5 w-full rounded-full" />
        <Skeleton className="h-3.5 w-28" />
      </Card>
    </aside>
  );
}

/**
 * Loading skeleton for Reviews inbox page — shown by Suspense while server fetches data
 */
export default function ReviewsLoading(): React.JSX.Element {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-3">
          <VerdictCardSkeleton />
          <InboxListSkeleton />
        </div>
        <SideColumnSkeleton />
      </div>
    </div>
  );
}
