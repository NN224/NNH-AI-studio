"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/geo-grid-card.tsx
// Geo-Grid visualization card showing local ranking coverage

import { useState, useEffect, memo, useCallback } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  ExternalLink,
  Map as MapIcon,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, sanitizeUrl } from "@/lib/utils";
import { formatTimeAgo, type TranslateFn } from "@/lib/format-time-ago";
import {
  getGeoGridResultsAction,
  runGeoGridCheckAction,
} from "@/app/actions/geo-grid";
import type {
  GeoGridDetailedResult,
  GeoGridConfig,
} from "@/app/actions/geo-grid";
import { toast } from "sonner";
import { GeoGridSetup } from "./geo-grid-setup";
import { GeoGridMap } from "./geo-grid-map";
import { logError } from "@/lib/logger/newrelic";

// ============================================================================
// Types
// ============================================================================

interface GeoGridCardProps {
  keywordId: string;
  keywordTerm: string;
  mapsUri?: string | null;
  locationCenter?: { lat: number; lng: number };
}

interface GridPointResult {
  lat: number;
  lng: number;
  rank: number | null;
}

function isGridPointResult(value: unknown): value is GridPointResult {
  const candidate = value as Partial<GridPointResult>;
  return (
    typeof candidate === "object" &&
    candidate !== null &&
    typeof candidate.lat === "number" &&
    typeof candidate.lng === "number" &&
    (candidate.rank === undefined ||
      candidate.rank === null ||
      typeof candidate.rank === "number")
  );
}

// ============================================================================
// Grid Cell Component (Memoized for performance with large grids)
// ============================================================================

function getRankColor(rank: number | null): string {
  if (rank === null) return "bg-zinc-600 text-zinc-300";
  if (rank <= 3) return "bg-emerald-500 text-white";
  if (rank <= 10) return "bg-amber-500/80 text-zinc-900";
  if (rank <= 20) return "bg-orange-500/80 text-white";
  return "bg-zinc-500 text-white"; // 20+ = gray ("Out")
}

const GridCell = memo(function GridCell({
  rank,
  size = "md",
}: {
  rank: number | null;
  size?: "sm" | "md" | "lg";
}): React.JSX.Element {
  const t = useTranslations("insights");

  const sizeClasses = {
    sm: "w-10 h-10 text-xs",
    md: "w-14 h-14 text-sm",
    lg: "w-20 h-20 text-lg",
  };

  return (
    <motion.div
      role="gridcell"
      aria-label={
        rank === null
          ? t("not_ranking_at_this_location")
          : t("rank_position", { rank })
      }
      tabIndex={0}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.15 }}
      transition={{ duration: 0.15 }}
      className={cn(
        "rounded-lg flex items-center justify-center font-bold cursor-pointer transition-shadow hover:shadow-lg will-change-transform",
        sizeClasses[size],
        getRankColor(rank),
      )}
      style={{ zIndex: 1 }}
    >
      <span aria-hidden="true">{rank === null ? "-" : rank}</span>
    </motion.div>
  );
});

// ============================================================================
// Legend Component
// ============================================================================

function GridLegend(): React.JSX.Element {
  const t = useTranslations("insights");

  const items = [
    { color: "bg-emerald-500", label: t("top_3") },
    { color: "bg-amber-500/80", label: t("top_10") },
    { color: "bg-orange-500/80", label: t("top_20") },
    { color: "bg-zinc-500", label: "20+" },
    { color: "bg-zinc-600", label: t("not_ranking") },
  ];

  return (
    <div className="flex items-center gap-4 text-xs">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-1.5">
          <div className={cn("w-3 h-3 rounded", item.color)} />
          <span className="text-zinc-400">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Stats Sidebar Component
// ============================================================================

function GridStats({
  result,
}: {
  result: GeoGridDetailedResult;
}): React.JSX.Element {
  const t = useTranslations("insights");
  const hasComparison =
    result.comparison !== null && result.comparison !== undefined;
  const avgRankLabel =
    result.stats.avgRank !== null && result.stats.avgRank !== undefined
      ? result.stats.avgRank.toFixed(1)
      : "-";

  return (
    <div className="w-48 space-y-3 shrink-0">
      {/* Coverage Score */}
      <div className="p-3.5 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
        <div className="text-xs opacity-80 mb-0.5">{t("coverage_score")}</div>
        <div className="text-3xl font-bold mb-1">
          {result.stats.coverageScore}%
        </div>
        {hasComparison && (
          <div className="flex items-center gap-1.5 text-xs">
            {(result.comparison?.coverageChange ?? 0) >= 0 ? (
              <TrendingUp className="w-3.5 h-3.5" />
            ) : (
              <TrendingUp className="w-3.5 h-3.5 rotate-180" />
            )}
            <span>
              {(result.comparison?.coverageChange ?? 0) >= 0 ? "+" : ""}
              {result.comparison?.coverageChange ?? 0}% {t("from_last_check")}
            </span>
          </div>
        )}
      </div>

      {/* Stats Mini Grid */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-center">
          <div className="text-xl font-bold text-emerald-500">
            {result.stats.top3Count}
          </div>
          <div className="text-[10px] text-zinc-500">{t("top_3")}</div>
        </div>
        <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-lg text-center">
          <div className="text-xl font-bold text-amber-500">
            {result.stats.top10Count}
          </div>
          <div className="text-[10px] text-zinc-500">{t("top_10")}</div>
        </div>
        <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-lg text-center">
          <div className="text-xl font-bold text-blue-400">{avgRankLabel}</div>
          <div className="text-[10px] text-zinc-500">{t("avg_rank")}</div>
        </div>
        <div className="p-2.5 bg-purple-500/10 border border-purple-500/20 rounded-lg text-center">
          <div className="text-xl font-bold text-purple-400">
            {result.totalPoints}
          </div>
          <div className="text-[10px] text-zinc-500">{t("total_ranking")}</div>
        </div>
      </div>

      {/* Last Check Info */}
      <div className="p-3 bg-zinc-800/50 rounded-lg space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-500">{t("last_checked")}</span>
          <span className="font-medium">
            {formatTimeAgo(new Date(result.checkedAt), t as TranslateFn)}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-500">{t("grid_size")}</span>
          <span className="font-medium">
            {result.gridSize}×{result.gridSize}
          </span>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Loading Skeleton
// ============================================================================

function GeoGridSkeleton(): React.JSX.Element {
  return (
    <Card className="border-indigo-500/20">
      <CardHeader className="border-b border-zinc-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Skeleton className="w-12 h-12 rounded-xl" />
            <div>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-64 mt-2" />
            </div>
          </div>
          <Skeleton className="h-10 w-28" />
        </div>
      </CardHeader>
      <CardContent className="p-6">
        <div className="flex gap-6">
          <Skeleton className="h-[350px] flex-1 rounded-xl" />
          <div className="w-48 space-y-3">
            <Skeleton className="h-32 rounded-xl" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-20 rounded-lg" />
              <Skeleton className="h-20 rounded-lg" />
              <Skeleton className="h-20 rounded-lg" />
              <Skeleton className="h-20 rounded-lg" />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// No Config State
// ============================================================================

function NoConfigState({
  keywordId,
  keywordTerm,
  mapsUri,
  locationCenter,
  onConfigured,
}: {
  keywordId: string;
  keywordTerm: string;
  mapsUri?: string | null;
  locationCenter?: { lat: number; lng: number };
  onConfigured: () => void;
}): React.JSX.Element {
  const t = useTranslations("insights");
  const safeMapsUri = sanitizeUrl(mapsUri);
  const hasMapsUri = typeof safeMapsUri === "string" && safeMapsUri !== "";

  return (
    <Card className="border-indigo-500/20">
      <CardContent className="p-12 text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-indigo-500/10 flex items-center justify-center mb-4">
          <MapIcon className="h-8 w-8 text-indigo-400" />
        </div>
        <h3 className="text-lg font-semibold mb-2">{t("setup_geo_grid")}</h3>
        <p className="text-muted-foreground mb-4 max-w-md mx-auto">
          {t("setup_geo_grid_desc", { keyword: keywordTerm })}
        </p>
        <GeoGridSetup
          keywordId={keywordId}
          keywordTerm={keywordTerm}
          defaultCenter={locationCenter}
          onSetupComplete={onConfigured}
        />
        {hasMapsUri && (
          <div className="pt-4 flex justify-center">
            <Button asChild variant="outline" size="sm" className="gap-2">
              <a href={safeMapsUri} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" />
                {t("open_in_google_maps")}
              </a>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function GeoGridCard({
  keywordId,
  keywordTerm,
  mapsUri,
  locationCenter,
}: GeoGridCardProps): React.JSX.Element {
  const t = useTranslations("insights");
  const safeMapsUri = sanitizeUrl(mapsUri);
  const hasMapsUri = typeof safeMapsUri === "string" && safeMapsUri !== "";
  const [config, setConfig] = useState<GeoGridConfig | null>(null);
  const [result, setResult] = useState<GeoGridDetailedResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);

  // Fetch geo-grid results with abort support
  useEffect((): (() => void) => {
    const controller = new AbortController();

    async function fetchResults(): Promise<void> {
      setIsLoading(true);

      try {
        // Note: Server Actions don't natively support AbortController yet,
        // but we use the signal to skip processing stale responses
        const response = await getGeoGridResultsAction({ keywordId });

        // Skip if request was aborted (user switched keywords)
        if (controller.signal.aborted) return;

        if (
          response.success &&
          response.data !== null &&
          response.data !== undefined
        ) {
          setConfig(response.data.config);
          setResult(response.data.result);
        }
      } catch (error) {
        // Skip error handling if aborted
        if (controller.signal.aborted) return;

        logError("[GeoGrid] Fetch error:", error);
        toast.error(t("failed_load_geo_grid"));
      } finally {
        // Only update loading state if not aborted
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void fetchResults();

    // Abort on cleanup (unmount or keywordId change)
    return () => {
      controller.abort();
    };
  }, [keywordId, t]);

  // Run new geo-grid check
  const handleRunCheck = async (): Promise<void> => {
    if (config === null) {
      toast.error(t("no_config_found"));
      return;
    }

    setIsRunning(true);

    try {
      const response = await runGeoGridCheckAction({ configId: config.id });

      if (
        response.success &&
        response.data !== null &&
        response.data !== undefined
      ) {
        // Refetch results after check
        const newResults = await getGeoGridResultsAction({ keywordId });

        if (
          newResults.success &&
          newResults.data !== null &&
          newResults.data !== undefined
        ) {
          setResult(newResults.data.result);
          toast.success(t("geo_grid_check_complete"));
        } else {
          throw new Error(
            newResults.error ?? "Failed to fetch updated results",
          );
        }
      } else {
        throw new Error(response.error ?? "Geo-grid check failed");
      }
    } catch (error) {
      logError("[GeoGrid] Run check error:", error);
      toast.error(
        error instanceof Error ? error.message : t("geo_grid_check_failed"),
      );
    } finally {
      setIsRunning(false);
    }
  };

  // Refetch results after configuration (must be before early returns for hook rules)
  const handleConfigured = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      const response = await getGeoGridResultsAction({ keywordId });
      if (
        response.success &&
        response.data !== null &&
        response.data !== undefined
      ) {
        setConfig(response.data.config);
        setResult(response.data.result);
      }
    } catch (error) {
      logError("[GeoGrid] Refetch error:", error);
    } finally {
      setIsLoading(false);
    }
  }, [keywordId]);

  if (isLoading) {
    return <GeoGridSkeleton />;
  }

  if (config === null) {
    return (
      <NoConfigState
        keywordId={keywordId}
        keywordTerm={keywordTerm}
        mapsUri={mapsUri}
        locationCenter={locationCenter}
        onConfigured={() => {
          void handleConfigured();
        }}
      />
    );
  }

  if (result === null) {
    return (
      <Card className="border-indigo-500/20">
        <CardHeader className="border-b border-zinc-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500">
                <MapIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">
                  {t("geo_grid_tracker")}
                </h2>
                <p className="text-sm text-zinc-500">
                  {t("local_ranking_for", { keyword: keywordTerm })}
                </p>
              </div>
            </div>
            <Button
              onClick={() => {
                void handleRunCheck();
              }}
              disabled={isRunning}
              className="bg-indigo-500 hover:bg-indigo-600"
            >
              <RefreshCw
                className={cn("w-4 h-4 mr-2", isRunning && "animate-spin")}
              />
              {t("run_check")}
            </Button>
          </div>
          {hasMapsUri && (
            <div className="pt-4">
              <Button asChild variant="outline" size="sm" className="gap-2">
                <a href={safeMapsUri} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  {t("open_in_google_maps")}
                </a>
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent className="p-12 text-center">
          <p className="text-muted-foreground">{t("no_results_yet")}</p>
        </CardContent>
      </Card>
    );
  }

  // Calculate grid dimensions
  const gridSize = result.gridSize;
  const points = Array.isArray(result.points)
    ? (result.points.filter(isGridPointResult) as GridPointResult[])
    : [];

  // Scale cell size based on grid size
  const cellSize: "sm" | "md" | "lg" =
    gridSize <= 3 ? "lg" : gridSize <= 5 ? "md" : "sm";
  const gridGap = gridSize <= 3 ? "gap-2" : gridSize <= 5 ? "gap-1.5" : "gap-1";

  return (
    <Card className="border-indigo-500/20 overflow-hidden">
      {/* Header */}
      <CardHeader className="border-b border-zinc-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500">
              <MapIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">{t("geo_grid_tracker")}</h2>
              <p className="text-sm text-zinc-500">
                {t("local_ranking_for", { keyword: keywordTerm })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-2xl font-bold text-emerald-500">
                {result.stats.coverageScore}%
              </div>
              <div className="text-xs text-zinc-500">{t("coverage_score")}</div>
            </div>
            <Button
              onClick={() => {
                void handleRunCheck();
              }}
              disabled={isRunning}
              className="bg-indigo-500 hover:bg-indigo-600"
            >
              <RefreshCw
                className={cn("w-4 h-4 mr-2", isRunning && "animate-spin")}
              />
              {t("run_check")}
            </Button>
          </div>
        </div>
        {hasMapsUri && (
          <div className="pt-4">
            <Button asChild variant="outline" size="sm" className="gap-2">
              <a href={safeMapsUri} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" />
                {t("open_in_google_maps")}
              </a>
            </Button>
          </div>
        )}
      </CardHeader>

      {/* Content */}
      <CardContent className="p-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Interactive Map (primary) or CSS Grid (fallback) */}
          {!mapFailed ? (
            <div className="flex-1 relative min-h-[500px] rounded-xl overflow-hidden">
              <GeoGridMap
                points={points}
                center={
                  locationCenter ??
                  (points.length > 0
                    ? {
                        lat: points[Math.floor(points.length / 2)]?.lat ?? 0,
                        lng: points[Math.floor(points.length / 2)]?.lng ?? 0,
                      }
                    : { lat: 0, lng: 0 })
                }
                gridSize={gridSize}
                className="w-full h-full min-h-[500px]"
                onError={() => setMapFailed(true)}
              />
              {/* Legend overlay */}
              <div
                className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-zinc-900/90 backdrop-blur-sm rounded-full px-5 py-2.5 border border-zinc-700/50 shadow-lg"
                style={{ zIndex: 50 }}
              >
                <GridLegend />
              </div>
            </div>
          ) : (
            <div className="flex-1 bg-zinc-950/50 rounded-xl p-6 min-h-[280px] flex items-center justify-center">
              <div className="flex flex-col items-center justify-center">
                {gridSize > 15 && (
                  <div className="text-xs text-zinc-500 mb-2">
                    {t("large_grid_warning")}
                  </div>
                )}
                <div
                  role="grid"
                  aria-label={t("geo_grid_visualization")}
                  className={cn("grid mb-4", gridGap)}
                  style={{
                    gridTemplateColumns: `repeat(${gridSize}, minmax(0, auto))`,
                  }}
                >
                  {Array.from({ length: gridSize }).map((_, rowIndex) => (
                    <div
                      role="row"
                      key={`row-${rowIndex}`}
                      className="contents"
                    >
                      {Array.from({ length: gridSize }).map((__, colIndex) => {
                        const pointIndex = rowIndex * gridSize + colIndex;
                        const hasPoint = pointIndex < points.length;
                        const point = hasPoint ? points[pointIndex] : null;
                        return (
                          <GridCell
                            key={
                              point !== null
                                ? `${point.lat}-${point.lng}`
                                : `cell-${rowIndex}-${colIndex}`
                            }
                            rank={point?.rank ?? null}
                            size={cellSize}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
                <GridLegend />
              </div>
            </div>
          )}

          {/* Stats Sidebar */}
          <GridStats result={result} />
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Helper Functions
// ============================================================================
