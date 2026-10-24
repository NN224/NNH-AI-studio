import React from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** The settings aside: a solid content column, never a floating layer. Lives in this
 * server-safe file so both the client nav and the server-rendered skeleton can read it. */
export const SETTINGS_ASIDE_CLASS =
  "hidden md:block md:w-72 lg:w-80 border-e border-border bg-ui-2 shrink-0 md:sticky md:top-14 md:h-[calc(100vh-3.5rem)] md:overflow-y-auto";

export function SettingsSkeleton(): React.ReactElement {
  return (
    <div className="min-h-screen flex flex-col bg-ui-1">
      <header className="h-14 border-b border-border flex items-center px-6 bg-ui-1 shrink-0 sticky top-0 z-10">
        <Skeleton className="h-6 w-32" />
      </header>

      <div className="flex-1 flex flex-col md:flex-row">
        <aside className={SETTINGS_ASIDE_CLASS}>
          <div className="p-5">
            <Card
              size="compact"
              className="flex-row items-center gap-3 mb-6 p-3"
            >
              <Skeleton className="w-11 h-11 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
            </Card>
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          </div>
        </aside>

        <div className="flex-1 p-5 md:p-8 lg:pe-16">
          <div className="space-y-6">
            <div className="space-y-2">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-4 w-48" />
            </div>
            <Card size="compact" className="flex-row items-center gap-4">
              <Skeleton className="w-16 h-16 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-40" />
              </div>
            </Card>
            <div className="grid grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-10" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
