import React from "react";
import { Card } from "@/components/ui/card";

export function SettingsSkeleton(): React.ReactElement {
  return (
    <div className="min-h-screen flex flex-col bg-ui-1">
      {/* Header Skeleton */}
      <header className="h-14 border-b border-ui-12/5 flex items-center px-6 bg-ui-1/50 shrink-0 sticky top-0 z-10">
        <div className="h-6 w-32 bg-ui-3 rounded animate-pulse" />
      </header>

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Sidebar Skeleton */}
        <aside className="hidden md:block md:w-72 lg:w-80 border-e border-ui-12/5 bg-ui-2/20 p-5 md:sticky md:top-14 md:h-[calc(100vh-3.5rem)] md:overflow-y-auto">
          <div className="flex items-center gap-3 mb-6 p-3 rounded-xl bg-ui-2/50 border border-ui-12/5">
            <div className="w-11 h-11 rounded-full bg-ui-3 animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-24 bg-ui-3 rounded animate-pulse" />
              <div className="h-3 w-32 bg-ui-3/50 rounded animate-pulse" />
            </div>
          </div>
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-10 bg-ui-3/30 rounded-lg animate-pulse"
              />
            ))}
          </div>
        </aside>

        {/* Content Skeleton */}
        <div className="flex-1 p-5 md:p-8 lg:pe-16">
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="h-6 w-24 bg-ui-3 rounded animate-pulse" />
              <div className="h-4 w-48 bg-ui-3/50 rounded animate-pulse" />
            </div>
            <Card size="compact" className="border-ui-12/5 p-5 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-ui-3 animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-24 bg-ui-3 rounded animate-pulse" />
                  <div className="h-3 w-40 bg-ui-3/50 rounded animate-pulse" />
                </div>
              </div>
            </Card>
            <div className="grid grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="h-3 w-16 bg-ui-3/50 rounded animate-pulse" />
                  <div className="h-10 bg-ui-3/30 rounded-lg animate-pulse" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
