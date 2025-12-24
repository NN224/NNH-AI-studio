"use client";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface SkeletonSectionProps {
  className?: string;
  variant?:
    | "map"
    | "sidebar"
    | "insights"
    | "form"
    | "list"
    | "stats"
    | "business-info";
  count?: number;
}

export function SkeletonSection({
  className,
  variant = "list",
  count = 1,
}: SkeletonSectionProps) {
  const renderSkeleton = () => {
    switch (variant) {
      case "map":
        return (
          <div
            className={cn(
              "relative bg-muted/20 rounded-lg overflow-hidden h-full min-h-[600px]",
              className,
            )}
          >
            {/* Map Loading Overlay */}
            <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm">
              <div className="text-center space-y-4">
                <Skeleton className="h-12 w-12 rounded-full mx-auto" />
                <Skeleton className="h-4 w-32 mx-auto" />
              </div>
            </div>
          </div>
        );

      case "sidebar":
        return (
          <div className={cn("space-y-3", className)}>
            {/* Sidebar Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="space-y-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>

            {/* Filter Row */}
            <div className="flex gap-2 mb-4">
              <Skeleton className="h-8 flex-1" />
              <Skeleton className="h-8 flex-1" />
            </div>

            {/* List Items */}
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="p-3 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <div className="flex items-center gap-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-5 w-16" />
              </Card>
            ))}
          </div>
        );

      case "insights":
        return (
          <Card className={cn("p-6 space-y-4", className)}>
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="p-3 space-y-2 bg-muted/20">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-4" />
                    <Skeleton className="h-6 w-12" />
                  </div>
                  <Skeleton className="h-3 w-20" />
                </Card>
              ))}
            </div>

            {/* Analysis */}
            <div className="space-y-2">
              <Skeleton className="h-4 w-24 mb-2" />
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-start gap-2">
                  <Skeleton className="h-4 w-4 mt-0.5" />
                  <Skeleton className="h-4 flex-1" />
                </div>
              ))}
            </div>
          </Card>
        );

      case "form":
        return (
          <div className={cn("space-y-4", className)}>
            {Array.from({ length: count }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </div>
        );

      case "stats":
        return (
          <div
            className={cn("grid grid-cols-1 md:grid-cols-4 gap-4", className)}
          >
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="p-6 space-y-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-3 w-32" />
              </Card>
            ))}
          </div>
        );

      case "business-info":
        return (
          <Card className={cn("p-6 space-y-6", className)}>
            {/* Section Header */}
            <div className="space-y-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-full max-w-md" />
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              {Array.from({ length: count || 3 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-2">
              <Skeleton className="h-10 w-24" />
              <Skeleton className="h-10 w-24" />
            </div>
          </Card>
        );

      case "list":
      default:
        return (
          <div className={cn("space-y-3", className)}>
            {Array.from({ length: count }).map((_, i) => (
              <Card key={i} className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                  <Skeleton className="h-8 w-20" />
                </div>
                <Skeleton className="h-4 w-full" />
                <div className="flex gap-2">
                  <Skeleton className="h-8 flex-1" />
                  <Skeleton className="h-8 flex-1" />
                </div>
              </Card>
            ))}
          </div>
        );
    }
  };

  return renderSkeleton();
}

/**
 * Map Loading Skeleton
 */
export function MapLoadingSkeleton({ className }: { className?: string }) {
  return <SkeletonSection variant="map" className={className} />;
}

/**
 * Sidebar Loading Skeleton
 */
export function SidebarLoadingSkeleton({ className }: { className?: string }) {
  return <SkeletonSection variant="sidebar" className={className} />;
}

/**
 * Insights Loading Skeleton
 */
export function InsightsLoadingSkeleton({ className }: { className?: string }) {
  return <SkeletonSection variant="insights" className={className} />;
}

/**
 * Business Info Loading Skeleton
 */
export function BusinessInfoLoadingSkeleton({
  className,
  fields = 3,
}: {
  className?: string;
  fields?: number;
}) {
  return (
    <SkeletonSection
      variant="business-info"
      count={fields}
      className={className}
    />
  );
}
