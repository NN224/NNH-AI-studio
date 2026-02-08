"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/geo-grid-setup.tsx
// Dialog for configuring Geo-Grid tracking for a keyword

import { useState, useCallback, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Map as MapIcon, Settings2, Grid3X3, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { setupGeoGridAction, previewGridAction } from "@/app/actions/geo-grid";
import { toast } from "sonner";
import { logError } from "@/lib/logger/newrelic";

// ============================================================================
// Types
// ============================================================================

interface GeoGridSetupProps {
  keywordId: string;
  keywordTerm: string;
  /** Default center from location coordinates */
  defaultCenter?: { lat: number; lng: number };
  /** Callback when setup is complete */
  onSetupComplete?: () => void;
  /** Optional trigger button - if not provided, renders default button */
  trigger?: React.ReactNode;
}

interface PreviewPoint {
  lat: number;
  lng: number;
  index: number;
}

type GridSize = 3 | 5 | 7;
type CheckFrequency = "daily" | "twice_weekly" | "weekly";

// ============================================================================
// Grid Size Visual Component
// ============================================================================

function GridSizeVisual({
  size,
  selected,
}: {
  size: GridSize;
  selected: boolean;
}): React.JSX.Element {
  return (
    <div
      className={cn(
        "w-12 h-12 rounded-lg border-2 p-1.5 transition-all",
        selected
          ? "border-indigo-500 bg-indigo-500/10"
          : "border-zinc-700 bg-zinc-800/50",
      )}
    >
      <div
        className="w-full h-full grid gap-0.5"
        style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
      >
        {Array.from({ length: size * size }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "rounded-sm",
              selected ? "bg-indigo-500" : "bg-zinc-600",
            )}
          />
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Preview Grid Component
// ============================================================================

function PreviewGrid({
  points,
  gridSize,
}: {
  points: PreviewPoint[];
  gridSize: GridSize;
}): React.JSX.Element | null {
  const t = useTranslations("insights");

  if (points.length === 0) return null;

  return (
    <div className="mt-4 p-4 bg-zinc-900/50 rounded-xl">
      <div className="text-xs text-zinc-500 mb-3 text-center">
        {t("grid_preview")} ({gridSize}×{gridSize} = {points.length}{" "}
        {t("points")})
      </div>
      <div
        className="grid gap-1 mx-auto w-fit"
        style={{ gridTemplateColumns: `repeat(${gridSize}, 1fr)` }}
      >
        {points.map((point) => (
          <div
            key={point.index}
            className="w-6 h-6 rounded bg-indigo-500/30 border border-indigo-500/50 flex items-center justify-center text-[10px] text-indigo-400"
            title={`${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`}
          >
            {point.index + 1}
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function GeoGridSetup({
  keywordId,
  keywordTerm,
  defaultCenter,
  onSetupComplete,
  trigger,
}: GeoGridSetupProps): React.JSX.Element {
  const t = useTranslations("insights");
  const [open, setOpen] = useState(false);

  // Form state
  const [gridSize, setGridSize] = useState<GridSize>(5);
  const [radiusKm, setRadiusKm] = useState(5);
  const [checkFrequency, setCheckFrequency] =
    useState<CheckFrequency>("weekly");
  const [centerLat, setCenterLat] = useState<number | null>(
    defaultCenter?.lat ?? null,
  );
  const [centerLng, setCenterLng] = useState<number | null>(
    defaultCenter?.lng ?? null,
  );

  const defaultLat = defaultCenter?.lat;
  const defaultLng = defaultCenter?.lng;
  const hasValidCenter =
    typeof defaultLat === "number" && typeof defaultLng === "number";

  // Sync center coordinates when defaultCenter prop changes (e.g., different location selected)
  useEffect(() => {
    if (defaultLat !== undefined && defaultLng !== undefined) {
      setCenterLat(defaultLat);
      setCenterLng(defaultLng);
    }
  }, [defaultLat, defaultLng]);

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewPoints, setPreviewPoints] = useState<PreviewPoint[]>([]);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Load preview
  const loadPreview = useCallback(async (): Promise<void> => {
    if (
      !hasValidCenter ||
      centerLat === null ||
      centerLat === undefined ||
      centerLng === null ||
      centerLng === undefined
    )
      return;
    // Cancel any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoadingPreview(true);
    try {
      const result = await previewGridAction({
        centerLat,
        centerLng,
        gridSize,
        radiusKm,
      });

      if (controller.signal.aborted) return;

      if (result.success && result.data !== null && result.data !== undefined) {
        setPreviewPoints(
          result.data.points.map(
            (p: { lat: number; lng: number }, i: number) => ({
              ...p,
              index: i,
            }),
          ),
        );
      } else {
        setPreviewPoints([]);
        logError("[GeoGridSetup] Preview failed:", result.error);
        toast.error(t("failed_preview_grid"));
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      logError("[GeoGridSetup] Preview error:", error);
      setPreviewPoints([]);
      toast.error(t("failed_preview_grid"));
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingPreview(false);
      }
    }
  }, [centerLat, centerLng, gridSize, radiusKm, t, hasValidCenter]);

  useEffect((): (() => void) => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Handle submit
  const handleSubmit = async (): Promise<void> => {
    if (
      !hasValidCenter ||
      centerLat === null ||
      centerLat === undefined ||
      centerLng === null ||
      centerLng === undefined
    ) {
      toast.error(t("failed_configure_geo_grid"));
      return;
    }
    setIsSubmitting(true);

    try {
      const result = await setupGeoGridAction({
        keywordId,
        gridSize,
        radiusKm,
        centerLat,
        centerLng,
        checkFrequency,
      });

      if (result.success) {
        toast.success(t("geo_grid_configured"));
        setOpen(false);
        if (onSetupComplete !== undefined) {
          onSetupComplete();
        }
      } else {
        toast.error(result.error ?? t("failed_configure_geo_grid"));
      }
    } catch (error) {
      logError("[GeoGridSetup] Submit error:", error);
      toast.error(t("failed_configure_geo_grid"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <MapIcon className="h-4 w-4 mr-2" />
            {t("configure_geo_grid")}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-indigo-500" />
            {t("setup_geo_grid")}
          </DialogTitle>
          <DialogDescription>
            {t("setup_geo_grid_dialog_desc", { keyword: keywordTerm })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Grid Size Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">{t("grid_size")}</Label>
            <RadioGroup
              value={String(gridSize)}
              onValueChange={(v) => setGridSize(Number(v) as GridSize)}
              className="flex gap-4"
            >
              {([3, 5, 7] as GridSize[]).map((size) => (
                <label
                  key={size}
                  htmlFor={`grid-${size}`}
                  className="flex flex-col items-center gap-2 cursor-pointer"
                >
                  <RadioGroupItem
                    value={String(size)}
                    className="sr-only"
                    id={`grid-${size}`}
                  />
                  <GridSizeVisual size={size} selected={gridSize === size} />
                  <span
                    className={cn(
                      "text-sm font-medium",
                      gridSize === size ? "text-indigo-400" : "text-zinc-500",
                    )}
                  >
                    {size}×{size}
                  </span>
                </label>
              ))}
            </RadioGroup>
            <p className="text-xs text-zinc-500">
              {t("grid_size_hint", { total: gridSize * gridSize })}
            </p>
          </div>

          {/* Radius Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">
                {t("search_radius")}
              </Label>
              <span className="text-sm font-bold text-indigo-400">
                {radiusKm} km
              </span>
            </div>
            <Slider
              value={[radiusKm]}
              onValueChange={(v) => setRadiusKm(v[0])}
              min={1}
              max={50}
              step={1}
              className="py-2"
              disabled={!hasValidCenter}
            />
            <p className="text-xs text-zinc-500">{t("search_radius_hint")}</p>
          </div>

          {/* Check Frequency */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">
              {t("check_frequency")}
            </Label>
            <Select
              value={checkFrequency}
              onValueChange={(v) => setCheckFrequency(v as CheckFrequency)}
              disabled={!hasValidCenter}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <CustomSelectContent>
                <SelectItem value="daily">{t("frequency_daily")}</SelectItem>
                <SelectItem value="twice_weekly">
                  {t("frequency_twice_weekly")}
                </SelectItem>
                <SelectItem value="weekly">{t("frequency_weekly")}</SelectItem>
              </CustomSelectContent>
            </Select>
          </div>

          {/* Center Coordinates (Read-only for now, uses location default) */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">
              {t("center_location")}
            </Label>
            <div className="p-3 bg-zinc-800/50 rounded-lg border border-zinc-700">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-500">{t("latitude")}</span>
                <span className="font-mono">
                  {hasValidCenter && centerLat !== null
                    ? centerLat.toFixed(6)
                    : t("coordinates_missing")}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm mt-1">
                <span className="text-zinc-500">{t("longitude")}</span>
                <span className="font-mono">
                  {hasValidCenter && centerLng !== null
                    ? centerLng.toFixed(6)
                    : t("coordinates_missing")}
                </span>
              </div>
            </div>
            <p className="text-xs text-zinc-500">{t("center_location_hint")}</p>
            {!hasValidCenter && (
              <p className="text-xs text-amber-400">
                {t("coordinates_missing")}
              </p>
            )}
          </div>

          {/* Preview Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void loadPreview();
            }}
            disabled={isLoadingPreview || !hasValidCenter}
            className="w-full"
          >
            {isLoadingPreview ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Grid3X3 className="h-4 w-4 mr-2" />
            )}
            {t("preview_grid")}
          </Button>

          {/* Preview Grid */}
          <PreviewGrid points={previewPoints} gridSize={gridSize} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("cancel")}
          </Button>
          <Button
            onClick={() => {
              void handleSubmit();
            }}
            disabled={isSubmitting || !hasValidCenter}
            className="bg-indigo-500 hover:bg-indigo-600"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <MapIcon className="h-4 w-4 mr-2" />
            )}
            {t("save_configuration")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
