"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Lazy-loaded chart components for code splitting
 * chart.js is ~500KB - only load when needed (admin pages)
 */

const ChartSkeleton = (): React.JSX.Element => (
  <div className="h-[300px] flex items-center justify-center">
    <Skeleton className="w-full h-full rounded-lg" />
  </div>
);

export const LazyRevenueLineChart = dynamic(
  () =>
    import("./revenue-line-chart").then((mod) => ({
      default: mod.RevenueLineChart,
    })),
  {
    loading: () => <ChartSkeleton />,
    ssr: false, // Charts don't need SSR
  },
);

export const LazyRevenuePieChart = dynamic(
  () =>
    import("./revenue-pie-chart").then((mod) => ({
      default: mod.RevenuePieChart,
    })),
  {
    loading: () => <ChartSkeleton />,
    ssr: false,
  },
);
