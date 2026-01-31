"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { performanceToCSV, downloadCSV } from "@/lib/export/csv-exporter";
import { exportElementToPDF } from "@/lib/export/pdf-exporter";
import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";

interface ExportMenuProps {
  locationName: string;
  data: CachedPerformanceMetrics | null;
  period: string;
  elementIdToCapture?: string;
}

export function ExportMenu({
  locationName,
  data,
  period,
  elementIdToCapture = "insights-dashboard-content",
}: ExportMenuProps) {
  const [isExporting, setIsExporting] = useState(false);
  const t = useTranslations("insights");

  const handleExportCSV = async () => {
    if (!data) {
      toast.error(t("export_no_data"));
      return;
    }

    setIsExporting(true);
    try {
      const csv = performanceToCSV(data, {
        filename: `${locationName}-performance`,
        includeHeaders: true,
      });
      downloadCSV(csv, `${locationName}-${period}-performance`);
      toast.success(t("export_csv_success"));
    } catch (error) {
      toast.error(t("export_csv_fail"));
      console.error(error);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPDF = async () => {
    // Guard: Check if report has content before exporting
    if (!data) {
      toast.error(t("export_no_data"));
      return;
    }

    // Additional guard: Verify DOM element exists and has content
    const element = document.getElementById(elementIdToCapture);
    if (!element || !element.textContent?.trim()) {
      toast.error(t("export_no_content"));
      return;
    }

    setIsExporting(true);
    const toastId = toast.loading(t("export_pdf_generating"));
    try {
      await exportElementToPDF(elementIdToCapture, {
        title: t("export_pdf_title", { locationName }),
        subtitle: t("export_pdf_subtitle", { period }),
        orientation: "landscape",
      });
      toast.success(t("export_pdf_success"));
    } catch (error) {
      toast.error(t("export_pdf_fail"));
      console.error(error);
    } finally {
      toast.dismiss(toastId);
      setIsExporting(false);
    }
  };

  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
      <TooltipProvider delayDuration={0}>
        {!menuOpen && (
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isExporting}
                  className="gap-2"
                >
                  {isExporting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">{t("export")}</span>
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p className="text-xs">{t("export_tooltip")}</p>
            </TooltipContent>
          </Tooltip>
        )}
        {menuOpen && (
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              disabled={isExporting}
              className="gap-2"
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">{t("export")}</span>
            </Button>
          </DropdownMenuTrigger>
        )}
      </TooltipProvider>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={handleExportCSV} disabled={!data}>
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          {t("export_as_csv")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleExportPDF} disabled={!data}>
          <FileText className="h-4 w-4 mr-2" />
          {t("export_as_pdf")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
