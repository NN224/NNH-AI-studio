"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Copy, FileText, Printer, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconChip } from "@/components/ui/icon-chip";
import { copyTextWithToast } from "@/lib/client/clipboard-feedback";
import { catalogueEntry } from "@/lib/assistant/reports/catalogue";
import { jsonLdScriptTag } from "@/lib/assistant/reports/local-business-schema";
import { homepageGraph } from "@/lib/assistant/reports/schema-graph";
import {
  auditPlainText,
  type AuditTranslate,
} from "@/lib/assistant/reports/audit-text";
import { reviewAnalysisPlainText } from "@/lib/assistant/reports/review-analysis-text";
import { postingPlanPlainText } from "@/lib/assistant/reports/posting-plan-text";
import { searchTermsPlainText } from "@/lib/assistant/reports/search-terms-text";
import { categoryCheckPlainText } from "@/lib/assistant/reports/categories";
import { monthlyReportPlainText } from "@/lib/assistant/reports/monthly-report-text";
import { actionPlanPlainText } from "@/lib/assistant/reports/action-plan-text";
import type { ReportBody } from "@/lib/assistant/reports/types";
import type { AssistantReportDetail } from "@/app/data/assistant-reports";
import { ActionPlanReportBody } from "./action-plan-report-body";
import { AuditReportBody } from "./audit-report-body";
import { CategoryCheckReportBody } from "./category-check-report-body";
import { DeleteReportDialog } from "./delete-report-dialog";
import { EventSchemaReportBody } from "./event-schema-report-body";
import { MonthlyReportBody } from "./monthly-report-body";
import { PostingPlanReportBody } from "./posting-plan-report-body";
import { ReviewAnalysisReportBody } from "./review-analysis-report-body";
import { SchemaReportBody } from "./schema-report-body";
import { SearchTermsReportBody } from "./search-terms-report-body";

interface ReportViewerProps {
  locationId: string;
  /** null when the report in the URL could not be read. */
  report: AssistantReportDetail | null;
  onBack: () => void;
  onDelete: (reportId: string) => Promise<void>;
}

// One body component and one copy text per kind.
function ReportBodyView({
  locationId,
  reportId,
  body,
}: {
  locationId: string;
  reportId: string;
  body: ReportBody;
}): React.JSX.Element {
  switch (body.kind) {
    case "schema":
      return (
        // Keyed by report so a name typed for one report never shows in another.
        <SchemaReportBody
          key={reportId}
          locationId={locationId}
          content={body.content}
        />
      );
    case "audit":
      return <AuditReportBody locationId={locationId} content={body.content} />;
    case "review_analysis":
      return (
        <ReviewAnalysisReportBody
          locationId={locationId}
          content={body.content}
        />
      );
    case "posting_plan":
      return (
        <PostingPlanReportBody
          locationId={locationId}
          reportId={reportId}
          content={body.content}
        />
      );
    case "search_terms":
      return (
        <SearchTermsReportBody locationId={locationId} content={body.content} />
      );
    case "categories":
      return (
        <CategoryCheckReportBody
          locationId={locationId}
          content={body.content}
        />
      );
    case "monthly_report":
      return <MonthlyReportBody content={body.content} />;
    case "action_plan":
      return (
        <ActionPlanReportBody locationId={locationId} content={body.content} />
      );
    case "event_schema":
      return (
        <EventSchemaReportBody
          key={reportId}
          locationId={locationId}
          content={body.content}
        />
      );
  }
}

function copyText(
  report: AssistantReportDetail,
  t: AuditTranslate,
  locale: string,
): string {
  const { body } = report;
  switch (body.kind) {
    case "schema":
      return jsonLdScriptTag(homepageGraph(body.content.jsonLd));
    case "audit":
      return auditPlainText(report.title, body.content, t);
    case "review_analysis":
      return reviewAnalysisPlainText(report.title, body.content, t, locale);
    case "posting_plan":
      return postingPlanPlainText(report.title, body.content, t, locale);
    case "search_terms":
      return searchTermsPlainText(report.title, body.content, t, locale);
    case "categories":
      return categoryCheckPlainText(report.title, body.content, t);
    case "monthly_report":
      return monthlyReportPlainText(report.title, body.content, t, locale);
    case "action_plan":
      return actionPlanPlainText(report.title, body.content, t, locale);
    case "event_schema":
      // No header copy: the code depends on the page inputs, so only the body's button copies it.
      return "";
  }
}

/** A saved report in place of the chat log. */
export function ReportViewer(props: ReportViewerProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  if (props.report === null) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-sm text-muted-foreground">
        <span dir="auto">{t("unreadable")}</span>
        <Button variant="outline" size="sm" onClick={props.onBack}>
          {t("back_to_chat")}
        </Button>
      </div>
    );
  }
  return <OpenReport {...props} report={props.report} />;
}

function OpenReport({
  locationId,
  report,
  onBack,
  onDelete,
}: ReportViewerProps & {
  report: AssistantReportDetail;
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const entry = catalogueEntry(report.kind);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
    new Date(report.createdAt),
  );

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-6">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onBack}
        className="-ms-2 text-muted-foreground print:hidden"
      >
        <ArrowLeft className="rtl:rotate-180" aria-hidden="true" />
        {t("back_to_chat")}
      </Button>

      <header className="mt-3 flex flex-wrap items-start gap-3">
        <IconChip
          icon={entry?.icon ?? FileText}
          tone={entry?.tone ?? "brand"}
        />
        <div className="min-w-0 flex-1">
          <h2 dir="auto" className="text-lg font-semibold text-ui-12">
            {report.title}
          </h2>
          <p className="text-xs text-ui-6">{date}</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          {/* The schema bodies have their own "Copy code" button beside the code. */}
          {report.body.kind !== "schema" && report.body.kind !== "event_schema" && (
            <Button
              type="button"
              variant="soft"
              size="sm"
              onClick={() =>
                void copyTextWithToast(copyText(report, t, locale), {
                  success: t("copied"),
                  error: t("copy_failed"),
                })
              }
            >
              <Copy aria-hidden="true" />
              {t("copy")}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer aria-hidden="true" />
            {t("print")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="icon-sm"
            aria-label={t("delete_report")}
            onClick={() => setConfirmingDelete(true)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </header>

      <div className="mt-6">
        <ReportBodyView
          locationId={locationId}
          reportId={report.id}
          body={report.body}
        />
      </div>

      <DeleteReportDialog
        reportId={confirmingDelete ? report.id : null}
        onClose={() => setConfirmingDelete(false)}
        onDelete={onDelete}
      />
    </article>
  );
}
