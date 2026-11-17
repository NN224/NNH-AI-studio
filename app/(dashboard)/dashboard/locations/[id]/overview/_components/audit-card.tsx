import type React from "react";
import { CircleCheck, ClipboardCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import type { AuditSignal, AuditSummary } from "@/lib/audit/signals";
import { auditVerdict } from "@/lib/overview/hub-verdicts";
import { rankPriorities } from "@/lib/audit/priorities";
import { OverviewCard, WarningRow } from "./overview-card";

const MAX_ROWS = 2;

interface AuditCardProps {
  href: string;
  locationId: string;
  signals: AuditSignal[];
  summary: AuditSummary;
}

const signalKey = (id: string): string => `signal_${id.replace(/-/g, "_")}`;

export function AuditCard({
  href,
  locationId,
  signals,
  summary,
}: AuditCardProps): React.JSX.Element {
  const t = useTranslations("overview_hub");
  const tAudit = useTranslations("audit");
  const verdict = auditVerdict(signals);
  const findings = rankPriorities(signals, locationId).slice(0, MAX_ROWS);
  const okSignals = signals
    .filter((s) => s.severity === "ok")
    .slice(0, MAX_ROWS - findings.length);
  const issues = summary.critical + summary.warning;
  const checked = issues + summary.ok;

  return (
    <OverviewCard
      icon={ClipboardCheck}
      tone="info"
      title={t("audit_title")}
      verdict={verdict}
      sentence={
        verdict === "good"
          ? t("audit_good")
          : t("audit_issues", { count: issues })
      }
      buttonLabel={t("audit_button")}
      href={href}
    >
      {checked > 0 ? (
        <p className="text-sm text-muted-foreground">
          <span className="text-2xl font-semibold tabular-nums text-foreground">
            {summary.ok}
          </span>{" "}
          {t("audit_checks_fine", { total: checked })}
        </p>
      ) : null}
      <ul className="space-y-1.5">
        {okSignals.map((s) => (
          <li
            key={s.id}
            className="flex items-center gap-2 text-sm text-muted-foreground"
          >
            <CircleCheck className="size-4 shrink-0" aria-hidden="true" />
            {tAudit(signalKey(s.id))}
          </li>
        ))}
        {findings.map((f) => (
          <WarningRow key={f.signalId}>
            <span className="flex-1">{tAudit(signalKey(f.signalId))}</span>
            <span className="text-xs font-medium">
              {f.severity === "critical"
                ? t("audit_critical")
                : t("audit_improve")}
            </span>
          </WarningRow>
        ))}
      </ul>
    </OverviewCard>
  );
}
