import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";

export interface CSVExportOptions {
  filename: string;
  includeHeaders?: boolean;
}

/**
 * Convert performance data to CSV format.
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

  const daily = data.dailyBreakdown ?? [];
  if (daily.length === 0) return "";

  const rows = daily.map((day) => [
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
 * Trigger a CSV download in the browser.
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
