"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/keyword-empty-states.tsx
// Skeleton loader, empty state, and error state for search keywords

import { Search } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface EmptyStatesProps {
  t: (key: string) => string;
}

export function SearchKeywordsSkeleton({ t }: EmptyStatesProps): React.JSX.Element {
  return (
    <Card aria-busy="true" aria-label={t("loading_search_keywords")}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="w-10 h-10 rounded-lg" />
            <div>
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-24 mt-1" />
            </div>
          </div>
          <Skeleton className="h-8 w-32" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="w-8 h-8 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-1.5 w-full" />
              </div>
              <Skeleton className="h-4 w-12" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function EmptyState({ t }: EmptyStatesProps): React.JSX.Element {
  return (
    <div className="text-center py-8">
      <div className="w-12 h-12 mx-auto rounded-full bg-zinc-800 flex items-center justify-center mb-3">
        <Search className="w-6 h-6 text-zinc-500" />
      </div>
      <p className="text-sm text-zinc-500">{t("no_search_keywords")}</p>
      <p className="text-xs text-zinc-600 mt-1">
        {t("no_search_keywords_desc")}
      </p>
    </div>
  );
}
