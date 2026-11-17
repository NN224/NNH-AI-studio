"use client";

import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconChip } from "@/components/ui/icon-chip";
import { cn } from "@/lib/utils";
import { REPORT_CATALOGUE } from "@/lib/assistant/reports/catalogue";
import type { ReportKind } from "@/lib/assistant/reports/types";

export interface CreateReportProps {
  onCreateReport: (kind: ReportKind) => void;
  /** The kind being created right now, or null. */
  creatingKind: ReportKind | null;
  /** AI reports left this month; null when the plan has no limit. */
  aiQuota: { remaining: number; limit: number } | null;
}

/** One card per report task in the catalogue. */
export function CreateReportCards({
  onCreateReport,
  creatingKind,
  aiQuota,
}: CreateReportProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const busy = creatingKind !== null;

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {REPORT_CATALOGUE.map((entry) => {
        const isCreating = creatingKind === entry.kind;
        return (
          <Card
            key={entry.kind}
            size="compact"
            interactive={!busy}
            className={cn("p-0", busy && !isCreating && "opacity-60")}
          >
            <Button
              type="button"
              variant="ghost"
              size="auto"
              disabled={busy}
              aria-busy={isCreating}
              onClick={() => onCreateReport(entry.kind)}
              className="w-full items-start justify-start gap-3 whitespace-normal rounded-xl px-4 py-3 text-start font-normal hover:bg-transparent disabled:opacity-100"
            >
              <IconChip icon={entry.icon} tone={entry.tone} size="sm" />
              <span className="min-w-0">
                <span
                  dir="auto"
                  className="block text-sm font-medium text-ui-9"
                >
                  {t(entry.titleKey)}
                </span>
                <span dir="auto" className="mt-0.5 block text-xs text-ui-6">
                  {isCreating ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2
                        className="size-3.5 animate-spin motion-reduce:animate-none"
                        aria-hidden="true"
                      />
                      {t(entry.pendingKey ?? "creating")}
                    </span>
                  ) : (
                    t(entry.descriptionKey)
                  )}
                </span>
                {entry.usesAi === true && aiQuota !== null && (
                  <span dir="auto" className="mt-1 block text-xs text-ui-6">
                    {t(entry.quotaKey ?? "review_analysis_quota", aiQuota)}
                  </span>
                )}
              </span>
            </Button>
          </Card>
        );
      })}
    </div>
  );
}
