import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

/** Loading state for the Profile page: verdict card, place card beside the gaps, then the detail rows. */
export default function ProfileLoading(): React.JSX.Element {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-10">
      <div className="space-y-2">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>

      <Card size="compact" className="space-y-3 p-5">
        <Skeleton className="h-6 w-32 rounded-full" />
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-1.5 w-full" />
      </Card>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Skeleton className="h-5 w-56" />
          <Card size="compact" className="w-full max-w-xl overflow-hidden p-0">
            <Skeleton className="h-40 w-full rounded-none" />
            <div className="space-y-3 p-4">
              <div className="flex items-center gap-3">
                <Skeleton className="-mt-10 size-16 rounded-full" />
                <Skeleton className="h-6 w-48" />
              </div>
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-16 w-full" />
            </div>
          </Card>
        </div>
        <div className="space-y-3">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      </div>

      <div className="space-y-3">
        <Skeleton className="h-5 w-28" />
        <Card size="compact" className="gap-0 divide-y divide-border/60 p-0">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="space-y-1.5 px-4 py-3">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-24" />
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
