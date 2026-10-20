import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Loading state for the Profile page
 * Single-column layout matching the profile shell (slim line + stacked section cards)
 */
export default function ProfileLoading(): React.JSX.Element {
  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Slim audit line skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-1 px-1">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>

      {/* Stacked section cards */}
      <div className="space-y-4">
        {/* Basic info */}
        <Card className="border-border bg-card/50">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <Skeleton className="h-5 w-32" />
              </div>
              <Skeleton className="h-4 w-12" />
            </div>
          </CardContent>
        </Card>

        {/* Hours */}
        <Card className="border-border bg-card/50">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <Skeleton className="h-5 w-28" />
              </div>
              <Skeleton className="h-4 w-12" />
            </div>
          </CardContent>
        </Card>

        {/* Description */}
        <Card className="border-border bg-card/50">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <Skeleton className="h-5 w-36" />
              </div>
              <Skeleton className="h-4 w-12" />
            </div>
          </CardContent>
        </Card>

        {/* Location & service area */}
        <Card className="border-border bg-card/50">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <Skeleton className="h-5 w-44" />
              </div>
              <Skeleton className="h-4 w-12" />
            </div>
          </CardContent>
        </Card>

        {/* Branding */}
        <Card className="border-border bg-card/50">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <Skeleton className="h-5 w-32" />
              </div>
              <Skeleton className="h-4 w-12" />
            </div>
          </CardContent>
        </Card>

        {/* Social profiles */}
        <Card className="border-border bg-card/50">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <Skeleton className="h-5 w-32" />
              </div>
              <Skeleton className="h-4 w-12" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
