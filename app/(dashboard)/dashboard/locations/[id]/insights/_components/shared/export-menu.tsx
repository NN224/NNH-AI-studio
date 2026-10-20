"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Download, FileSpreadsheet, Printer, Loader2 } from "lucide-react";
import { toast } from "sonner";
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
import { performanceToCSV, downloadCSV } from "@/lib/export/csv-exporter";
import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";
import { logError } from "@/lib/logger";

interface ExportMenuProps {
  locationName: string;
  data: CachedPerformanceMetrics | null;
  period: string;
}

export function ExportMenu({
  locationName,
  data,
  period,
}: ExportMenuProps): React.JSX.Element {
  const [isExporting, setIsExporting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const t = useTranslations("insights");
  const hasData = data !== null && data !== undefined;

  const handleExportCSV = (): void => {
    if (!hasData) {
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
      logError("Failed to export CSV", error);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = (): void => {
    if (!hasData) {
      toast.error(t("export_no_data"));
      return;
    }
    window.print();
  };

  const ExportButton = (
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
  );

  return (
    <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
      <TooltipProvider delayDuration={0}>
        {!menuOpen && (
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>{ExportButton}</DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p className="text-xs">{t("export_tooltip")}</p>
            </TooltipContent>
          </Tooltip>
        )}
        {menuOpen && (
          <DropdownMenuTrigger asChild>{ExportButton}</DropdownMenuTrigger>
        )}
      </TooltipProvider>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={handleExportCSV}
          disabled={!hasData}
        >
          <FileSpreadsheet className="h-4 w-4 me-2" />
          {t("export_as_csv")}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={handlePrint}
          disabled={!hasData}
        >
          <Printer className="h-4 w-4 me-2" />
          {t("print_save_pdf")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
