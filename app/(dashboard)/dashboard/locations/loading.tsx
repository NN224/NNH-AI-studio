import { LocationsSkeleton } from "@/components/locations";

export default function LocationsLoading(): React.ReactElement {
  return (
    <div className="space-y-6">
      {/* Header skeleton */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="h-8 w-32 animate-pulse rounded bg-zinc-800" />
          <div className="mt-2 h-4 w-64 animate-pulse rounded bg-zinc-800/50" />
        </div>
        <div className="h-10 w-28 animate-pulse rounded bg-zinc-800" />
      </div>

      {/* Toolbar skeleton */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="h-10 w-64 animate-pulse rounded bg-zinc-800/50" />
        <div className="flex items-center gap-2">
          <div className="h-10 w-10 animate-pulse rounded bg-zinc-800/50" />
          <div className="h-10 w-10 animate-pulse rounded bg-zinc-800/50" />
          <div className="h-6 w-px bg-white/10" />
          <div className="h-10 w-20 animate-pulse rounded bg-zinc-800/50" />
        </div>
      </div>

      {/* Grid skeleton */}
      <LocationsSkeleton />
    </div>
  );
}
