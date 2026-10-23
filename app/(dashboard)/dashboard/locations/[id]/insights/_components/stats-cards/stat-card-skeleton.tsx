"use client";

import { useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function StatCardSkeleton(): React.JSX.Element {
  const tCommon = useTranslations("common");
  return (
    <Card
      className="relative overflow-hidden border-border"
      aria-busy="true"
      aria-label={tCommon("loading_statistic")}
    >
      <div
        className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-ui-5 to-transparent bg-[length:200%_100%] animate-shimmer"
        aria-hidden="true"
      />
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between mb-3">
          <Skeleton className="w-9 h-9 rounded-lg" />
          <Skeleton className="w-14 h-5 rounded-md" />
        </div>
        <Skeleton className="h-8 w-20 mb-1" />
        <Skeleton className="h-4 w-24 mb-1" />
        <Skeleton className="h-3 w-32" />
      </CardContent>
    </Card>
  );
}
