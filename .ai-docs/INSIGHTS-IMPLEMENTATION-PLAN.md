# Insights Implementation Plan - NNH AI Studio

> **Created**: 2026-01-17
> **Status**: Ready for Implementation
> **Priority**: High

---

## Overview

This document outlines the complete implementation plan for all remaining Insights features. Each phase includes exact file paths, code examples, and API usage to ensure correct implementation.

---

## Current State Summary

| Feature              | Status     | Database | Service | UI  |
| -------------------- | ---------- | -------- | ------- | --- |
| Performance API      | ✅ Done    | ✅       | ✅      | ✅  |
| Geo-Grid Tracking    | ✅ Done    | ✅       | ✅      | ✅  |
| Search Keywords      | ✅ Done    | ✅       | ✅      | ✅  |
| Export Data          | ✅ Done    | -        | ✅      | ✅  |
| Add Keyword          | ✅ Done    | ✅       | ✅      | ✅  |
| Competitor Tracking  | ❌ Partial | ✅       | ❌      | ❌  |
| Event Correlation    | 🚧 Partial | ✅       | ✅      | ❌  |
| Predictive Analytics | ❌ Planned | ✅       | ❌      | ❌  |
| Automated Reports    | ❌ Planned | ✅       | ❌      | ❌  |
| Conversational AI    | ❌ Planned | ✅       | ❌      | ❌  |

---

## Phase 1: Export Data (Priority: HIGH)

### 1.1 Files to Create/Modify

```
lib/export/
├── csv-exporter.ts      # NEW - CSV generation
├── pdf-exporter.ts      # NEW - PDF generation
└── index.ts             # NEW - Export utilities

app/actions/
└── export.ts            # NEW - Server actions for export

app/(dashboard)/dashboard/locations/[id]/insights/
└── _components/shared/
    └── export-menu.tsx  # MODIFY - Add actual export functions
```

### 1.2 CSV Exporter Implementation

```typescript
// lib/export/csv-exporter.ts
import { CachedPerformanceMetrics } from "@/lib/google/types/performance";

export interface CSVExportOptions {
  filename: string;
  includeHeaders?: boolean;
  dateFormat?: "ISO" | "readable";
}

/**
 * Convert performance data to CSV format
 */
export function performanceToCSV(
  data: CachedPerformanceMetrics,
  options: CSVExportOptions,
): string {
  const headers = [
    "Date",
    "Total Views",
    "Maps Desktop",
    "Maps Mobile",
    "Search Desktop",
    "Search Mobile",
    "Total Actions",
    "Calls",
    "Website Clicks",
    "Directions",
    "Bookings",
  ];

  const rows = data.dailyMetrics.map((day) => [
    day.date,
    day.views.total,
    day.views.maps_desktop,
    day.views.maps_mobile,
    day.views.search_desktop,
    day.views.search_mobile,
    day.actions.total,
    day.actions.calls,
    day.actions.website,
    day.actions.directions,
    day.actions.bookings,
  ]);

  const csvContent = [
    options.includeHeaders !== false ? headers.join(",") : null,
    ...rows.map((row) => row.join(",")),
  ]
    .filter(Boolean)
    .join("\n");

  return csvContent;
}

/**
 * Convert search keywords to CSV
 */
export function keywordsToCSV(
  keywords: Array<{ keyword: string; impressions: number; percentage: number }>,
): string {
  const headers = ["Keyword", "Impressions", "Percentage"];
  const rows = keywords.map((k) => [
    `"${k.keyword.replace(/"/g, '""')}"`, // Escape quotes
    k.impressions,
    `${k.percentage.toFixed(2)}%`,
  ]);

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

/**
 * Trigger browser download of CSV file
 */
export function downloadCSV(content: string, filename: string): void {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}.csv`);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
```

### 1.3 PDF Exporter Implementation

```typescript
// lib/export/pdf-exporter.ts
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

export interface PDFExportOptions {
  title: string;
  subtitle?: string;
  orientation?: "portrait" | "landscape";
  includeCharts?: boolean;
}

/**
 * Export a DOM element to PDF
 * Use this to capture the entire insights dashboard
 */
export async function exportElementToPDF(
  elementId: string,
  options: PDFExportOptions,
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error(`Element with id "${elementId}" not found`);
  }

  // Capture the element as canvas
  const canvas = await html2canvas(element, {
    scale: 2, // Higher quality
    useCORS: true,
    logging: false,
    backgroundColor: "#ffffff",
  });

  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF({
    orientation: options.orientation || "landscape",
    unit: "mm",
    format: "a4",
  });

  // Add title
  pdf.setFontSize(20);
  pdf.text(options.title, 15, 20);

  if (options.subtitle) {
    pdf.setFontSize(12);
    pdf.setTextColor(100);
    pdf.text(options.subtitle, 15, 28);
  }

  // Add the captured image
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  const imgWidth = pdfWidth - 30;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  pdf.addImage(
    imgData,
    "PNG",
    15,
    35,
    imgWidth,
    Math.min(imgHeight, pdfHeight - 50),
  );

  // Save the PDF
  const filename = options.title.toLowerCase().replace(/\s+/g, "-");
  pdf.save(`${filename}-${new Date().toISOString().split("T")[0]}.pdf`);
}

/**
 * Generate a text-based PDF report (no screenshots)
 */
export function generatePerformanceReport(
  locationName: string,
  data: {
    period: string;
    totalViews: number;
    totalActions: number;
    topKeywords: string[];
    insights: string[];
  },
): jsPDF {
  const pdf = new jsPDF();
  let yPos = 20;

  // Header
  pdf.setFontSize(24);
  pdf.setTextColor(0, 0, 0);
  pdf.text("Performance Report", 20, yPos);
  yPos += 10;

  pdf.setFontSize(14);
  pdf.setTextColor(100);
  pdf.text(locationName, 20, yPos);
  yPos += 8;

  pdf.setFontSize(10);
  pdf.text(`Period: ${data.period}`, 20, yPos);
  yPos += 15;

  // Metrics
  pdf.setFontSize(16);
  pdf.setTextColor(0);
  pdf.text("Key Metrics", 20, yPos);
  yPos += 10;

  pdf.setFontSize(12);
  pdf.text(`Total Views: ${data.totalViews.toLocaleString()}`, 25, yPos);
  yPos += 7;
  pdf.text(`Total Actions: ${data.totalActions.toLocaleString()}`, 25, yPos);
  yPos += 15;

  // Top Keywords
  if (data.topKeywords.length > 0) {
    pdf.setFontSize(16);
    pdf.text("Top Search Keywords", 20, yPos);
    yPos += 10;

    pdf.setFontSize(11);
    data.topKeywords.slice(0, 10).forEach((keyword, i) => {
      pdf.text(`${i + 1}. ${keyword}`, 25, yPos);
      yPos += 6;
    });
    yPos += 10;
  }

  // AI Insights
  if (data.insights.length > 0) {
    pdf.setFontSize(16);
    pdf.text("AI Insights", 20, yPos);
    yPos += 10;

    pdf.setFontSize(11);
    data.insights.forEach((insight) => {
      const lines = pdf.splitTextToSize(insight, 170);
      pdf.text(lines, 25, yPos);
      yPos += lines.length * 6 + 4;
    });
  }

  // Footer
  pdf.setFontSize(8);
  pdf.setTextColor(150);
  pdf.text(
    `Generated by NNH AI Studio on ${new Date().toLocaleDateString()}`,
    20,
    pdf.internal.pageSize.getHeight() - 10,
  );

  return pdf;
}
```

### 1.4 Server Action

```typescript
// app/actions/export.ts
"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { getLocationPerformance } from "@/lib/google/performance-service";

const exportPerformanceSchema = z.object({
  locationId: z.string().uuid(),
  startDate: z.string(),
  endDate: z.string(),
  format: z.enum(["csv", "json"]),
});

/**
 * Get performance data formatted for export
 * Note: Actual file generation happens on client side
 */
export const getExportData = createSafeAction(
  exportPerformanceSchema,
  async (input, ctx) => {
    const { locationId, startDate, endDate, format } = input;

    // Verify ownership
    if (!(await ctx.helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Access denied");
    }

    const result = await getLocationPerformance(
      locationId,
      new Date(startDate),
      new Date(endDate),
    );

    if (!result.success || !result.data) {
      throw new Error(result.error || "Failed to fetch data");
    }

    if (format === "json") {
      return {
        data: result.data,
        filename: `performance-${startDate}-to-${endDate}`,
      };
    }

    // For CSV, return structured data that client will convert
    return {
      data: result.data,
      filename: `performance-${startDate}-to-${endDate}`,
    };
  },
);
```

### 1.5 Update Export Menu Component

```typescript
// app/(dashboard)/dashboard/locations/[id]/insights/_components/shared/export-menu.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { performanceToCSV, downloadCSV } from "@/lib/export/csv-exporter";
import { exportElementToPDF } from "@/lib/export/pdf-exporter";
import { useInsightsStore } from "@/stores/insights-store";

interface ExportMenuProps {
  locationId: string;
  locationName: string;
}

export function ExportMenu({ locationId, locationName }: ExportMenuProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { performanceData, selectedPeriod } = useInsightsStore();

  const handleExportCSV = async () => {
    if (!performanceData) {
      toast.error("No data available to export");
      return;
    }

    setIsExporting(true);
    try {
      const csv = performanceToCSV(performanceData, {
        filename: `${locationName}-performance`,
        includeHeaders: true,
      });
      downloadCSV(csv, `${locationName}-${selectedPeriod}-performance`);
      toast.success("CSV exported successfully!");
    } catch (error) {
      toast.error("Failed to export CSV");
      console.error(error);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      await exportElementToPDF("insights-dashboard", {
        title: `${locationName} - Performance Report`,
        subtitle: `Period: ${selectedPeriod}`,
        orientation: "landscape",
      });
      toast.success("PDF exported successfully!");
    } catch (error) {
      toast.error("Failed to export PDF");
      console.error(error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={isExporting}>
          {isExporting ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Download className="h-4 w-4 mr-2" />
          )}
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={handleExportCSV}>
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          Export as CSV
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleExportPDF}>
          <FileText className="h-4 w-4 mr-2" />
          Export as PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

### 1.6 Dependencies to Install

```bash
pnpm add jspdf html2canvas
pnpm add -D @types/jspdf
```

---

## Phase 2: Add Keyword Feature (Priority: HIGH)

### 2.1 Files to Create/Modify

```
app/actions/
└── keywords.ts          # NEW - Keyword CRUD actions

app/(dashboard)/dashboard/locations/[id]/insights/
└── _components/rank-tracking/
    ├── add-keyword-dialog.tsx  # NEW - Dialog component
    └── keywords-table.tsx      # MODIFY - Add delete/edit
```

### 2.2 Database Schema (Already Exists)

```typescript
// lib/db/schema.ts - keywords table already exists
// Just need to use it properly

// The table structure:
// - id: uuid
// - locationId: uuid (FK to locations)
// - term: text              // column name is term (not keyword)
// - createdAt: timestamp
// - updatedAt: timestamp
```

### 2.3 Server Actions

```typescript
// app/actions/keywords.ts
"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { keywords } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";

// Schemas
const addKeywordSchema = z.object({
  locationId: z.string().uuid(),
  keyword: z.string().min(2).max(100),
});

const deleteKeywordSchema = z.object({
  keywordId: z.string().uuid(),
  locationId: z.string().uuid(),
});

const getKeywordsSchema = z.object({
  locationId: z.string().uuid(),
});

/**
 * Add a new keyword to track
 */
export const addKeyword = createSafeAction(
  addKeywordSchema,
  async (input, ctx) => {
    const { locationId, keyword } = input;

    // Verify ownership
    if (!(await ctx.helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Access denied");
    }

    // Check for duplicates
    const existing = await ctx.db
      .select()
      .from(keywords)
      .where(
        and(
          eq(keywords.locationId, locationId),
          eq(keywords.term, keyword.toLowerCase().trim()),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      throw new Error("This keyword is already being tracked");
    }

    // Check keyword limit (e.g., 20 per location)
    const count = await ctx.db
      .select({ count: ctx.db.$count(keywords) })
      .from(keywords)
      .where(eq(keywords.locationId, locationId));

    if (Number(count[0]?.count || 0) >= 20) {
      throw new Error(
        "Maximum 20 keywords per location. Please remove some first.",
      );
    }

    // Insert new keyword
    const [newKeyword] = await ctx.db
      .insert(keywords)
      .values({
        locationId,
        term: keyword.toLowerCase().trim(),
      })
      .returning();

    revalidatePath(`/dashboard/locations/${locationId}/insights`);

    return {
      success: true,
      keyword: newKeyword,
    };
  },
);

/**
 * Delete a tracked keyword
 */
export const deleteKeyword = createSafeAction(
  deleteKeywordSchema,
  async (input, ctx) => {
    const { keywordId, locationId } = input;

    // Verify ownership
    if (!(await ctx.helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Access denied");
    }

    await ctx.db
      .delete(keywords)
      .where(
        and(eq(keywords.id, keywordId), eq(keywords.locationId, locationId)),
      );

    revalidatePath(`/dashboard/locations/${locationId}/insights`);

    return { success: true };
  },
);

/**
 * Get all keywords for a location
 */
export const getKeywords = createSafeAction(
  getKeywordsSchema,
  async (input, ctx) => {
    const { locationId } = input;

    // Verify ownership
    if (!(await ctx.helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Access denied");
    }

    const locationKeywords = await ctx.db
      .select()
      .from(keywords)
      .where(eq(keywords.locationId, locationId))
      .orderBy(keywords.createdAt);

    return {
      success: true,
      keywords: locationKeywords,
    };
  },
);
```

### 2.4 Add Keyword Dialog Component

```typescript
// app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/add-keyword-dialog.tsx
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { addKeyword } from "@/app/actions/keywords";

const formSchema = z.object({
  keyword: z
    .string()
    .min(2, "Keyword must be at least 2 characters")
    .max(100, "Keyword must be less than 100 characters"),
});

interface AddKeywordDialogProps {
  locationId: string;
  onSuccess?: () => void;
}

export function AddKeywordDialog({ locationId, onSuccess }: AddKeywordDialogProps) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      keyword: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    try {
      const result = await addKeyword({
        locationId,
        keyword: values.keyword,
      });

      if (result.success) {
        toast.success(`Keyword "${values.keyword}" added successfully!`);
        form.reset();
        setOpen(false);
        onSuccess?.();
      } else {
        toast.error(result.error || "Failed to add keyword");
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Keyword
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Keyword to Track</DialogTitle>
          <DialogDescription>
            Enter a keyword to track its ranking in Google Maps and Search.
            Examples: "restaurant near me", "best coffee shop", "your business name"
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="keyword">Keyword</Label>
              <Input
                id="keyword"
                placeholder="e.g., best restaurant dubai"
                {...form.register("keyword")}
              />
              {form.formState.errors.keyword && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.keyword.message}
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Keyword
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

---

## Phase 3: Competitor Tracking (Priority: MEDIUM-HIGH)

### 3.1 Files to Create/Modify

```
lib/services/
└── competitor-service.ts    # NEW - Competitor data fetching

app/actions/
└── competitors.ts           # NEW - CRUD actions

app/(dashboard)/dashboard/locations/[id]/insights/
└── _components/competitors/
    ├── competitors-section.tsx     # MODIFY - Replace placeholder
    ├── add-competitor-dialog.tsx   # NEW
    ├── competitor-card.tsx         # NEW
    └── competitor-comparison.tsx   # NEW - Charts
```

### 3.2 Database Schema (Already Exists)

```typescript
// From lib/db/schema.ts
// competitorTracking table:
// - id, locationId, competitorPlaceId, competitorName
// - currentRating, currentReviewCount, priceLevel
// - lastCheckedAt, createdAt

// competitorSnapshots table:
// - id, trackingId, rating, reviewCount
// - rankPosition, capturedAt
```

### 3.3 Competitor Service

```typescript
// lib/services/competitor-service.ts
import { db } from "@/lib/db";
import {
  competitorTracking,
  competitorSnapshots,
  locations,
} from "@/lib/db/schema";
import { eq, desc, and, gte } from "drizzle-orm";

// Note: Google Places API is needed for fetching competitor data
// API Key should be in GOOGLE_PLACES_API_KEY env variable

const PLACES_API_BASE = "https://places.googleapis.com/v1/places";

interface PlaceDetails {
  id: string;
  displayName: { text: string };
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  formattedAddress?: string;
  googleMapsUri?: string;
}

/**
 * Search for competitors using Google Places API
 */
export async function searchCompetitors(
  query: string,
  locationBias: { lat: number; lng: number },
  radius: number = 5000,
): Promise<PlaceDetails[]> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    throw new Error("Google Places API key not configured");
  }

  const response = await fetch(`${PLACES_API_BASE}:searchText`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.rating,places.userRatingCount,places.priceLevel,places.formattedAddress,places.googleMapsUri",
    },
    body: JSON.stringify({
      textQuery: query,
      locationBias: {
        circle: {
          center: { latitude: locationBias.lat, longitude: locationBias.lng },
          radius: radius,
        },
      },
      maxResultCount: 20,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Failed to search places");
  }

  const data = await response.json();
  return data.places || [];
}

/**
 * Get details for a specific place (competitor)
 */
export async function getCompetitorDetails(
  placeId: string,
): Promise<PlaceDetails | null> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    throw new Error("Google Places API key not configured");
  }

  const response = await fetch(`${PLACES_API_BASE}/${placeId}`, {
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "id,displayName,rating,userRatingCount,priceLevel,formattedAddress,googleMapsUri",
    },
  });

  if (!response.ok) {
    return null;
  }

  return response.json();
}

/**
 * Refresh competitor data and create snapshot
 */
export async function refreshCompetitorData(trackingId: string): Promise<void> {
  const competitor = await db.query.competitorTracking.findFirst({
    where: eq(competitorTracking.id, trackingId),
  });

  if (!competitor) {
    throw new Error("Competitor not found");
  }

  const details = await getCompetitorDetails(competitor.competitorPlaceId);
  if (!details) {
    throw new Error("Failed to fetch competitor details");
  }

  // Update competitor tracking record
  await db
    .update(competitorTracking)
    .set({
      currentRating: details.rating?.toString() || null,
      currentReviewCount: details.userRatingCount || 0,
      lastCheckedAt: new Date(),
    })
    .where(eq(competitorTracking.id, trackingId));

  // Create snapshot
  await db.insert(competitorSnapshots).values({
    trackingId,
    rating: details.rating?.toString() || null,
    reviewCount: details.userRatingCount || 0,
    capturedAt: new Date(),
  });
}

/**
 * Get competitor comparison data
 */
export async function getCompetitorComparison(locationId: string) {
  // Get location data
  const location = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
  });

  if (!location) {
    throw new Error("Location not found");
  }

  // Get all competitors
  const competitors = await db
    .select()
    .from(competitorTracking)
    .where(eq(competitorTracking.locationId, locationId));

  // Get recent snapshots for trend analysis
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const competitorData = await Promise.all(
    competitors.map(async (comp) => {
      const snapshots = await db
        .select()
        .from(competitorSnapshots)
        .where(
          and(
            eq(competitorSnapshots.trackingId, comp.id),
            gte(competitorSnapshots.capturedAt, thirtyDaysAgo),
          ),
        )
        .orderBy(desc(competitorSnapshots.capturedAt));

      return {
        ...comp,
        snapshots,
        trend: calculateTrend(snapshots),
      };
    }),
  );

  return {
    yourBusiness: {
      name: location.locationName,
      rating: location.averageRating,
      reviews: location.currentReviewCount,
    },
    competitors: competitorData,
  };
}

function calculateTrend(snapshots: any[]): "up" | "down" | "stable" {
  if (snapshots.length < 2) return "stable";
  const latest = parseFloat(snapshots[0]?.rating || "0");
  const oldest = parseFloat(snapshots[snapshots.length - 1]?.rating || "0");
  if (latest > oldest) return "up";
  if (latest < oldest) return "down";
  return "stable";
}
```

### 3.4 Server Actions

```typescript
// app/actions/competitors.ts
"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { competitorTracking } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  searchCompetitors,
  getCompetitorDetails,
  getCompetitorComparison,
  refreshCompetitorData,
} from "@/lib/services/competitor-service";

const searchCompetitorsSchema = z.object({
  locationId: z.string().uuid(),
  query: z.string().min(2),
});

const addCompetitorSchema = z.object({
  locationId: z.string().uuid(),
  placeId: z.string(),
  name: z.string(),
});

const removeCompetitorSchema = z.object({
  trackingId: z.string().uuid(),
  locationId: z.string().uuid(),
});

/**
 * Search for potential competitors
 */
export const searchForCompetitors = createSafeAction(
  searchCompetitorsSchema,
  async (input, ctx) => {
    const { locationId, query } = input;

    if (!(await ctx.helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Access denied");
    }

    // Get location coordinates
    const location = await ctx.db.query.locations.findFirst({
      where: eq(locations.id, locationId),
    });

    if (!location?.latitude || !location?.longitude) {
      throw new Error("Location coordinates not available");
    }

    const results = await searchCompetitors(query, {
      lat: parseFloat(location.latitude),
      lng: parseFloat(location.longitude),
    });

    // Filter out your own business
    const filtered = results.filter(
      (place) => place.id !== location.googlePlaceId,
    );

    return {
      success: true,
      competitors: filtered,
    };
  },
);

/**
 * Add a competitor to track
 */
export const addCompetitor = createSafeAction(
  addCompetitorSchema,
  async (input, ctx) => {
    const { locationId, placeId, name } = input;

    if (!(await ctx.helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Access denied");
    }

    // Check for existing
    const existing = await ctx.db
      .select()
      .from(competitorTracking)
      .where(
        and(
          eq(competitorTracking.locationId, locationId),
          eq(competitorTracking.competitorPlaceId, placeId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      throw new Error("This competitor is already being tracked");
    }

    // Check limit (e.g., 10 competitors)
    const count = await ctx.db
      .select({ count: ctx.db.$count(competitorTracking) })
      .from(competitorTracking)
      .where(eq(competitorTracking.locationId, locationId));

    if (Number(count[0]?.count || 0) >= 10) {
      throw new Error("Maximum 10 competitors. Please remove some first.");
    }

    // Get competitor details
    const details = await getCompetitorDetails(placeId);

    // Insert
    const [competitor] = await ctx.db
      .insert(competitorTracking)
      .values({
        locationId,
        competitorPlaceId: placeId,
        competitorName: name,
        currentRating: details?.rating?.toString() || null,
        currentReviewCount: details?.userRatingCount || 0,
        lastCheckedAt: new Date(),
      })
      .returning();

    revalidatePath(`/dashboard/locations/${locationId}/insights`);

    return {
      success: true,
      competitor,
    };
  },
);

/**
 * Remove a competitor
 */
export const removeCompetitor = createSafeAction(
  removeCompetitorSchema,
  async (input, ctx) => {
    const { trackingId, locationId } = input;

    if (!(await ctx.helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Access denied");
    }

    await ctx.db
      .delete(competitorTracking)
      .where(
        and(
          eq(competitorTracking.id, trackingId),
          eq(competitorTracking.locationId, locationId),
        ),
      );

    revalidatePath(`/dashboard/locations/${locationId}/insights`);

    return { success: true };
  },
);

/**
 * Get competitor comparison data
 */
export const getCompetitors = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input, ctx) => {
    if (!(await ctx.helpers.verifyLocationOwnership(input.locationId))) {
      throw new Error("Access denied");
    }

    const data = await getCompetitorComparison(input.locationId);
    return { success: true, data };
  },
);
```

---

## Phase 4: Event Correlation Engine (Priority: MEDIUM)

### 4.1 Overview

The Event Correlation Engine connects performance changes to business events (new posts, reviews, profile updates).

### 4.2 Files to Create

```
lib/services/
└── event-correlation-service.ts  # NEW

lib/inngest/functions/
└── detect-events.ts              # NEW - Background job
```

### 4.3 Event Detection Service

```typescript
// lib/services/event-correlation-service.ts
import { db } from "@/lib/db";
import { insightEvents, reviews, posts, locations } from "@/lib/db/schema";
import { eq, and, gte, lte, desc } from "drizzle-orm";

export type EventType =
  | "new_review"
  | "negative_review"
  | "positive_review"
  | "new_post"
  | "profile_update"
  | "hours_change"
  | "photo_added";

export interface DetectedEvent {
  type: EventType;
  date: Date;
  description: string;
  impact: "positive" | "negative" | "neutral";
  confidence: number; // 0-1
  relatedEntityId?: string;
}

/**
 * Detect events that occurred in a date range
 */
export async function detectEvents(
  locationId: string,
  startDate: Date,
  endDate: Date,
): Promise<DetectedEvent[]> {
  const events: DetectedEvent[] = [];

  // 1. Detect new reviews
  const newReviews = await db
    .select()
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        gte(reviews.createdAt, startDate),
        lte(reviews.createdAt, endDate),
      ),
    )
    .orderBy(desc(reviews.createdAt));

  for (const review of newReviews) {
    const rating = review.starRating || 3;
    let type: EventType = "new_review";
    let impact: "positive" | "negative" | "neutral" = "neutral";

    if (rating <= 2) {
      type = "negative_review";
      impact = "negative";
    } else if (rating >= 4) {
      type = "positive_review";
      impact = "positive";
    }

    events.push({
      type,
      date: review.createdAt,
      description: `${rating}-star review from ${review.reviewerName}`,
      impact,
      confidence: 0.9,
      relatedEntityId: review.id,
    });
  }

  // 2. Detect new posts
  const newPosts = await db
    .select()
    .from(posts)
    .where(
      and(
        eq(posts.locationId, locationId),
        gte(posts.createdAt, startDate),
        lte(posts.createdAt, endDate),
      ),
    );

  for (const post of newPosts) {
    events.push({
      type: "new_post",
      date: post.createdAt,
      description: `New post published: ${post.content?.slice(0, 50)}...`,
      impact: "positive",
      confidence: 0.7,
      relatedEntityId: post.id,
    });
  }

  // Sort by date
  return events.sort((a, b) => b.date.getTime() - a.date.getTime());
}

/**
 * Calculate correlation between events and performance changes
 */
export async function calculateEventImpact(
  locationId: string,
  eventDate: Date,
  daysBefore: number = 3,
  daysAfter: number = 7,
): Promise<{
  viewsChange: number;
  actionsChange: number;
  correlationScore: number;
}> {
  // Get performance data before the event
  const beforeStart = new Date(eventDate);
  beforeStart.setDate(beforeStart.getDate() - daysBefore);

  const afterEnd = new Date(eventDate);
  afterEnd.setDate(afterEnd.getDate() + daysAfter);

  // This would query the performance cache
  // Simplified for example
  return {
    viewsChange: 0, // Percentage change
    actionsChange: 0,
    correlationScore: 0.5,
  };
}

/**
 * Save detected events to database
 */
export async function saveDetectedEvents(
  locationId: string,
  events: DetectedEvent[],
): Promise<void> {
  for (const event of events) {
    await db.insert(insightEvents).values({
      locationId,
      eventType: event.type,
      eventDate: event.date,
      description: event.description,
      impact: event.impact,
      confidence: event.confidence.toString(),
      relatedEntityId: event.relatedEntityId,
    });
  }
}
```

### 4.4 Inngest Background Job

```typescript
// lib/inngest/functions/detect-events.ts
import { inngest } from "@/lib/inngest/client";
import {
  detectEvents,
  saveDetectedEvents,
} from "@/lib/services/event-correlation-service";

/**
 * Daily job to detect and correlate events
 * Runs at 2 AM every day
 */
export const detectEventsJob = inngest.createFunction(
  { id: "detect-insight-events", name: "Detect Insight Events" },
  { cron: "0 2 * * *" }, // 2 AM daily
  async ({ step }) => {
    // Get all active locations
    const locations = await step.run("get-locations", async () => {
      const { db } = await import("@/lib/db");
      const { locations } = await import("@/lib/db/schema");
      return db.select({ id: locations.id }).from(locations);
    });

    // Process each location
    for (const location of locations) {
      await step.run(`detect-events-${location.id}`, async () => {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 1); // Last 24 hours

        const events = await detectEvents(location.id, startDate, endDate);
        if (events.length > 0) {
          await saveDetectedEvents(location.id, events);
        }

        return { locationId: location.id, eventsDetected: events.length };
      });
    }

    return { processed: locations.length };
  },
);
```

---

## Phase 5: Predictive Analytics (Priority: MEDIUM)

### 5.1 Overview

Simple linear regression for forecasting metrics.

### 5.2 Implementation

```typescript
// lib/services/prediction-service.ts
import { db } from "@/lib/db";
import { locationPerformanceCache, insightPredictions } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

interface DataPoint {
  date: Date;
  value: number;
}

/**
 * Simple linear regression
 */
function linearRegression(data: DataPoint[]): {
  slope: number;
  intercept: number;
} {
  const n = data.length;
  if (n < 2) return { slope: 0, intercept: data[0]?.value || 0 };

  // Convert dates to numeric (days from first date)
  const firstDate = data[0].date.getTime();
  const points = data.map((d) => ({
    x: (d.date.getTime() - firstDate) / (1000 * 60 * 60 * 24), // Days
    y: d.value,
  }));

  const sumX = points.reduce((sum, p) => sum + p.x, 0);
  const sumY = points.reduce((sum, p) => sum + p.y, 0);
  const sumXY = points.reduce((sum, p) => sum + p.x * p.y, 0);
  const sumXX = points.reduce((sum, p) => sum + p.x * p.x, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  return { slope, intercept };
}

/**
 * Generate predictions for the next N days
 */
export async function generatePredictions(
  locationId: string,
  metric: "views" | "actions",
  daysAhead: number = 7,
): Promise<{
  predictions: Array<{ date: Date; value: number; confidence: number }>;
  trend: "up" | "down" | "stable";
  warning?: string;
}> {
  // Get historical data (last 30 days)
  const cached = await db
    .select()
    .from(locationPerformanceCache)
    .where(eq(locationPerformanceCache.locationId, locationId))
    .orderBy(desc(locationPerformanceCache.periodStart))
    .limit(1);

  if (!cached[0]?.dailyMetrics) {
    return {
      predictions: [],
      trend: "stable",
      warning: "Not enough historical data for predictions",
    };
  }

  const dailyMetrics = cached[0].dailyMetrics as Array<{
    date: string;
    views: { total: number };
    actions: { total: number };
  }>;

  // Extract data points
  const dataPoints: DataPoint[] = dailyMetrics.map((day) => ({
    date: new Date(day.date),
    value: metric === "views" ? day.views.total : day.actions.total,
  }));

  if (dataPoints.length < 7) {
    return {
      predictions: [],
      trend: "stable",
      warning: "Need at least 7 days of data for predictions",
    };
  }

  // Calculate regression
  const { slope, intercept } = linearRegression(dataPoints);

  // Generate predictions
  const lastDate = dataPoints[dataPoints.length - 1].date;
  const lastX =
    (lastDate.getTime() - dataPoints[0].date.getTime()) / (1000 * 60 * 60 * 24);

  const predictions = [];
  for (let i = 1; i <= daysAhead; i++) {
    const futureDate = new Date(lastDate);
    futureDate.setDate(futureDate.getDate() + i);

    const predictedValue = Math.max(
      0,
      Math.round(intercept + slope * (lastX + i)),
    );

    // Confidence decreases with time
    const confidence = Math.max(0.3, 0.9 - i * 0.08);

    predictions.push({
      date: futureDate,
      value: predictedValue,
      confidence,
    });
  }

  // Determine trend
  let trend: "up" | "down" | "stable" = "stable";
  if (slope > 0.5) trend = "up";
  else if (slope < -0.5) trend = "down";

  // Generate warning if declining significantly
  let warning: string | undefined;
  if (trend === "down" && slope < -2) {
    warning = `${metric === "views" ? "Views" : "Actions"} are declining. Consider posting more content or responding to reviews.`;
  }

  return { predictions, trend, warning };
}

/**
 * Save predictions to database
 */
export async function savePredictions(
  locationId: string,
  metric: string,
  predictions: Array<{ date: Date; value: number; confidence: number }>,
): Promise<void> {
  for (const pred of predictions) {
    await db.insert(insightPredictions).values({
      locationId,
      metricName: metric, // schema: metricName
      predictionDate: pred.date, // schema: predictionDate
      predictedValue: pred.value.toString(),
      confidenceIntervalLow: Math.round(
        pred.value * (1 - (1 - pred.confidence)),
      ),
      confidenceIntervalHigh: Math.round(
        pred.value * (1 + (1 - pred.confidence)),
      ),
      confidenceScore: pred.confidence.toString(),
      createdAt: new Date(),
    });
  }
}
```

---

## Phase 6: Automated Reports (Priority: LOW)

### 6.1 Files to Create

```
lib/services/
└── report-service.ts        # NEW

lib/inngest/functions/
└── generate-reports.ts      # NEW - Scheduled reports

app/(dashboard)/dashboard/locations/[id]/insights/
└── _components/reports/
    ├── report-settings.tsx  # NEW - Schedule configuration
    └── report-preview.tsx   # NEW - Preview before sending
```

### 6.2 Report Generation Service

```typescript
// lib/services/report-service.ts
import jsPDF from "jspdf";
import { db } from "@/lib/db";
import { scheduledReports, reportHistory, locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getLocationPerformance } from "@/lib/google/performance-service";

export interface ReportConfig {
  locationId: string;
  frequency: "weekly" | "monthly";
  dayOfWeek?: number; // 0-6 for weekly
  dayOfMonth?: number; // 1-31 for monthly
  recipients: string[];
  includeCharts: boolean;
  includeKeywords: boolean;
  includeCompetitors: boolean;
}

/**
 * Generate a PDF report
 */
export async function generateReport(locationId: string): Promise<Buffer> {
  // Get location
  const location = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
  });

  if (!location) {
    throw new Error("Location not found");
  }

  // Get performance data (last 30 days)
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 30);

  const performance = await getLocationPerformance(
    locationId,
    startDate,
    endDate,
  );

  // Create PDF
  const pdf = new jsPDF();
  let yPos = 20;

  // Header
  pdf.setFontSize(24);
  pdf.text("Monthly Performance Report", 20, yPos);
  yPos += 15;

  pdf.setFontSize(16);
  pdf.text(location.locationName, 20, yPos);
  yPos += 10;

  pdf.setFontSize(10);
  pdf.setTextColor(100);
  pdf.text(
    `Report Period: ${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`,
    20,
    yPos,
  );
  yPos += 20;

  // Metrics Section
  pdf.setFontSize(18);
  pdf.setTextColor(0);
  pdf.text("Key Metrics", 20, yPos);
  yPos += 12;

  if (performance.success && performance.data) {
    const data = performance.data;
    pdf.setFontSize(12);

    pdf.text(
      `Total Views: ${data.aggregated?.totalViews?.toLocaleString() || 0}`,
      25,
      yPos,
    );
    yPos += 8;
    pdf.text(
      `Total Actions: ${data.aggregated?.totalActions?.toLocaleString() || 0}`,
      25,
      yPos,
    );
    yPos += 8;

    // Breakdown
    if (data.aggregated?.views) {
      const views = data.aggregated.views;
      pdf.text(
        `  - Maps (Desktop): ${views.maps_desktop?.toLocaleString() || 0}`,
        30,
        yPos,
      );
      yPos += 6;
      pdf.text(
        `  - Maps (Mobile): ${views.maps_mobile?.toLocaleString() || 0}`,
        30,
        yPos,
      );
      yPos += 6;
      pdf.text(
        `  - Search (Desktop): ${views.search_desktop?.toLocaleString() || 0}`,
        30,
        yPos,
      );
      yPos += 6;
      pdf.text(
        `  - Search (Mobile): ${views.search_mobile?.toLocaleString() || 0}`,
        30,
        yPos,
      );
      yPos += 12;
    }

    if (data.aggregated?.actions) {
      const actions = data.aggregated.actions;
      pdf.text(
        `  - Phone Calls: ${actions.calls?.toLocaleString() || 0}`,
        30,
        yPos,
      );
      yPos += 6;
      pdf.text(
        `  - Website Clicks: ${actions.website?.toLocaleString() || 0}`,
        30,
        yPos,
      );
      yPos += 6;
      pdf.text(
        `  - Direction Requests: ${actions.directions?.toLocaleString() || 0}`,
        30,
        yPos,
      );
      yPos += 12;
    }
  }

  // Footer
  pdf.setFontSize(8);
  pdf.setTextColor(150);
  pdf.text(
    `Generated by NNH AI Studio on ${new Date().toLocaleString()}`,
    20,
    pdf.internal.pageSize.getHeight() - 10,
  );

  // Convert to buffer
  const pdfBuffer = Buffer.from(pdf.output("arraybuffer"));
  return pdfBuffer;
}

/**
 * Save report to history
 */
export async function saveReportToHistory(
  reportId: string,
  pdfBuffer: Buffer,
  sentTo: string[],
): Promise<void> {
  await db.insert(reportHistory).values({
    reportId,
    generatedAt: new Date(),
    sentTo,
    status: "sent",
    // In production, you'd upload pdfBuffer to storage and save URL
  });
}
```

---

## Phase 7: Testing Checklist

### 7.1 Unit Tests to Add

```typescript
// tests/unit/export.test.ts
describe("Export Functions", () => {
  it("should generate valid CSV from performance data");
  it("should handle empty data gracefully");
  it("should escape special characters in CSV");
});

// tests/unit/predictions.test.ts
describe("Prediction Service", () => {
  it("should calculate linear regression correctly");
  it("should generate predictions for 7 days");
  it("should detect declining trends");
});

// tests/integration/competitors.test.ts
describe("Competitor Tracking", () => {
  it("should add competitor with valid place ID");
  it("should reject duplicate competitors");
  it("should enforce competitor limit");
});
```

---

## Phase 8: Environment Variables

```bash
# Add to .env.local

# For Competitor Tracking (Google Places API)
GOOGLE_PLACES_API_KEY=your_places_api_key

# For Email Reports (optional)
RESEND_API_KEY=your_resend_api_key
REPORT_FROM_EMAIL=reports@nnh-ai-studio.com
```

---

## Implementation Order

| Order | Phase   | Feature              | Effort   | Dependencies       |
| ----- | ------- | -------------------- | -------- | ------------------ |
| 1     | Phase 1 | Export Data          | 0.5 day  | jspdf, html2canvas |
| 2     | Phase 2 | Add Keyword          | 0.5 day  | None               |
| 3     | Phase 3 | Competitor Tracking  | 2 days   | Google Places API  |
| 4     | Phase 4 | Event Correlation    | 1 day    | Inngest            |
| 5     | Phase 5 | Predictive Analytics | 1.5 days | None               |
| 6     | Phase 6 | Automated Reports    | 2 days   | Resend (email)     |

**Total Estimated Effort: 7.5 days**

---

## Notes

1. **All database tables already exist** - No migrations needed
2. **RLS policies are in place** - Security is handled
3. **Follow existing patterns** - Use `createSafeAction`, Zustand stores, etc.
4. **Test thoroughly** - Each feature needs unit and integration tests
5. **Arabic support** - Add translations to `messages/ar.json` for new UI strings
