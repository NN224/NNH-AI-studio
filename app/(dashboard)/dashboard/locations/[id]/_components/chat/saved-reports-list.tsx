"use client";

import { useState } from "react";
import { FileText, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { IconChip } from "@/components/ui/icon-chip";
import { cn } from "@/lib/utils";
import { catalogueEntry } from "@/lib/assistant/reports/catalogue";
import type { AssistantReportSummary } from "@/app/data/assistant-reports";
import { DeleteReportDialog } from "./delete-report-dialog";

export interface SavedReportsProps {
  reports: AssistantReportSummary[];
  activeReportId: string | null;
  onOpenReport: (reportId: string) => void;
  onDeleteReport: (reportId: string) => Promise<void>;
}

/** The sidebar's reports, above the conversations. Renders nothing when there are none. */
export function SavedReportsList({
  reports,
  activeReportId,
  onOpenReport,
  onDeleteReport,
  onNavigate,
}: SavedReportsProps & { onNavigate?: () => void }): React.JSX.Element | null {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  if (reports.length === 0) return null;

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
  });

  return (
    <section className="mb-3 border-b border-border pb-3">
      <h3 dir="auto" className="px-3 pb-1 text-xs font-medium text-ui-7">
        {t("saved_reports")}
      </h3>
      <ul className="space-y-0.5">
        {reports.map((report) => {
          const isActive = report.id === activeReportId;
          const entry = catalogueEntry(report.kind);
          return (
            <li key={report.id} className="group relative">
              <Button
                type="button"
                variant="ghost"
                size="auto"
                aria-current={isActive ? "true" : undefined}
                aria-label={t("open_report", { title: report.title })}
                onClick={() => {
                  onOpenReport(report.id);
                  onNavigate?.();
                }}
                className={cn(
                  "w-full justify-start gap-2 whitespace-normal rounded-lg py-2 ps-2 pe-9 text-start font-normal",
                  isActive && "bg-ui-3 font-medium text-foreground",
                )}
              >
                <IconChip
                  icon={entry?.icon ?? FileText}
                  tone={entry?.tone ?? "brand"}
                  size="sm"
                />
                <span className="min-w-0">
                  <span dir="auto" className="block truncate text-sm">
                    {report.title}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {dateFormatter.format(new Date(report.createdAt))}
                  </span>
                </span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={t("delete_report")}
                onClick={() => setPendingDeleteId(report.id)}
                className={cn(
                  "absolute end-1 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-danger",
                  "opacity-0 focus-visible:opacity-100 group-hover:opacity-100",
                  isActive && "opacity-100",
                )}
              >
                <Trash2 className="size-4" />
              </Button>
            </li>
          );
        })}
      </ul>
      <DeleteReportDialog
        reportId={pendingDeleteId}
        onClose={() => setPendingDeleteId(null)}
        onDelete={onDeleteReport}
      />
    </section>
  );
}
