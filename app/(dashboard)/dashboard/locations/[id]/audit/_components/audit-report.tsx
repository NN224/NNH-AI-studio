import type React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CircleHelp,
  MessageSquare,
  Activity,
  User,
  XCircle,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import type { AuditSignal, AuditSeverity } from "@/lib/audit/signals";
import type { LocationAudit } from "@/app/data/audit";

/**
 * The audit report.
 *
 * Ordered by severity rather than by section, because the point of the page is
 * the first screen: whatever is worst about this profile should be readable
 * without scrolling. The section grouping is kept underneath for context.
 */

const SEVERITY_STYLES: Record<
  AuditSeverity,
  { icon: typeof AlertTriangle; text: string; dot: string; border: string }
> = {
  critical: {
    icon: XCircle,
    text: "text-red-400",
    dot: "bg-red-500",
    border: "border-red-500/30",
  },
  warning: {
    icon: AlertTriangle,
    text: "text-amber-400",
    dot: "bg-amber-500",
    border: "border-amber-500/30",
  },
  ok: {
    icon: CheckCircle2,
    text: "text-emerald-400",
    dot: "bg-emerald-500",
    border: "border-white/5",
  },
  unknown: {
    icon: CircleHelp,
    text: "text-zinc-500",
    dot: "bg-zinc-600",
    border: "border-white/5",
  },
};

/** Worst first — the ranking is the product. */
const SEVERITY_ORDER: Record<AuditSeverity, number> = {
  critical: 0,
  warning: 1,
  unknown: 2,
  ok: 3,
};

function translationKey(signalId: string): string {
  return `signal_${signalId.replace(/-/g, "_")}`;
}

interface SignalRowProps {
  signal: AuditSignal;
  label: string;
  hint: string;
  detail: string;
  severityLabel: string;
}

function SignalRow({
  signal,
  label,
  hint,
  detail,
  severityLabel,
}: SignalRowProps): React.JSX.Element {
  const style = SEVERITY_STYLES[signal.severity];
  const Icon = style.icon;

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border bg-zinc-900/40 p-4",
        style.border,
      )}
    >
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", style.text)} />
      {/* Severity is otherwise carried by colour and icon alone, which a
          screen reader cannot convey. */}
      <span className="sr-only">{severityLabel}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-sm font-medium text-zinc-100">{label}</span>
          <span className={cn("text-sm font-semibold", style.text)}>
            {detail}
          </span>
        </div>
        {signal.severity !== "ok" && (
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">{hint}</p>
        )}
      </div>
    </div>
  );
}

interface AuditReportProps {
  audit: LocationAudit;
}

export async function AuditReport({
  audit,
}: AuditReportProps): Promise<React.JSX.Element> {
  const t = await getTranslations("audit");

  const { summary, profileScore } = audit;
  const verdictStyle =
    summary.critical > 0
      ? SEVERITY_STYLES.critical
      : summary.warning > 0
        ? SEVERITY_STYLES.warning
        : summary.ok > 0
          ? SEVERITY_STYLES.ok
          : SEVERITY_STYLES.unknown;

  /** Activity signals read as elapsed time; review signals read as counts. */
  const describe = (signal: AuditSignal): string => {
    if (signal.daysSince !== null) {
      return t("days_ago", { days: signal.daysSince });
    }
    if (signal.id.startsWith("last-")) {
      return t("never");
    }
    if (signal.value === null) {
      return t("no_data");
    }
    // Ratio-graded findings show both: the count is what you act on, the
    // share is what the verdict was measured against.
    if (signal.ratio !== null) {
      return `${signal.value} (${Math.round(signal.ratio * 100)}%)`;
    }
    return String(signal.value);
  };

  const renderSection = (
    title: string,
    icon: typeof Activity,
    signals: AuditSignal[],
  ): React.JSX.Element => {
    const Icon = icon;
    const sorted = [...signals].sort(
      (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
    );

    return (
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
          <Icon className="h-3.5 w-3.5" />
          {title}
        </h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {sorted.map((signal) => (
            <SignalRow
              key={signal.id}
              signal={signal}
              label={t(translationKey(signal.id))}
              hint={t(`${translationKey(signal.id)}_hint`)}
              detail={describe(signal)}
              severityLabel={t(`severity_${signal.severity}`)}
            />
          ))}
        </div>
      </section>
    );
  };

  const topImprovements = profileScore.improvements
    .filter((improvement) => improvement.priority === "high")
    .slice(0, 5);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-6 sm:px-6">
      {/* Verdict */}
      <header
        className={cn(
          "rounded-2xl border bg-zinc-900/40 p-5",
          verdictStyle.border,
        )}
      >
        <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
          {t("title")}
        </p>
        <h1
          className={cn("mt-1 text-2xl font-bold", verdictStyle.text)}
          data-testid="audit-verdict"
        >
          {t(`verdict_${summary.verdict}`)}
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          {summary.critical + summary.warning > 0
            ? t("findings_count", {
                critical: summary.critical,
                warning: summary.warning,
              })
            : t("all_clear")}
        </p>
        <p className="mt-1 text-xs text-zinc-500">{t("subtitle")}</p>
      </header>

      {renderSection(t("section_activity"), Activity, audit.activitySignals)}
      {renderSection(t("section_reviews"), MessageSquare, audit.reviewSignals)}

      {/* Profile completeness — the existing score engine, surfaced here */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
          <User className="h-3.5 w-3.5" />
          {t("section_completeness")}
        </h2>
        <div className="rounded-xl border border-white/5 bg-zinc-900/40 p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-zinc-400">
              {profileScore.stats.completedFields}/
              {profileScore.stats.totalFields}
            </span>
            <span className="text-2xl font-bold text-zinc-100">
              {profileScore.percentage}%
            </span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${profileScore.percentage}%` }}
            />
          </div>
          {topImprovements.length > 0 && (
            <ul className="mt-4 space-y-2">
              {topImprovements.map((improvement) => (
                <li
                  key={improvement.id}
                  className="flex items-start gap-2 text-sm text-zinc-400"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                  <span>{improvement.title}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
