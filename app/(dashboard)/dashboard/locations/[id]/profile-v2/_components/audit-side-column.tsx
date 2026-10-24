import type React from "react";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getLocationAudit } from "@/app/data/audit";
import type { AuditSignal } from "@/lib/audit/signals";
// shortcut: prototype reads the audit tab's helpers directly; when the merge lands they move to
// lib/audit/ (a page must not import another page's folders).
import { getFindingActionHref } from "../../audit/_lib/finding-links";
import {
  SEVERITY_ORDER,
  SEVERITY_STYLES,
} from "../../audit/_components/signal-row";

// Findings whose fix lives on this merged page jump to its section instead of another tab.
const IN_PAGE: Record<string, string> = {
  "/attributes": "#attributes",
  "/media": "#photos",
  "/profile": "#info",
};

function fixHref(signal: AuditSignal, locationId: string): string | null {
  const href = getFindingActionHref(signal.id, locationId);
  if (href === null) return null;
  const suffix =
    href.split(`/locations/${encodeURIComponent(locationId)}`)[1] ?? "";
  return IN_PAGE[suffix] ?? href;
}

function key(id: string): string {
  return `signal_${id.replace(/-/g, "_")}`;
}

/** The audit as the Profile tab's compass: score, verdict and a "fix now" list. */
export async function AuditSideColumn({
  locationId,
}: {
  locationId: string;
}): Promise<React.JSX.Element | null> {
  const [audit, t] = await Promise.all([
    getLocationAudit(locationId),
    getTranslations("audit"),
  ]);
  if (audit === null) return null;

  const { summary, profileScore } = audit;
  const open = [
    ...audit.visibilitySignals,
    ...audit.activitySignals,
    ...audit.reviewSignals,
  ]
    .filter((s) => s.severity === "critical" || s.severity === "warning")
    .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
    .slice(0, 6);

  return (
    <div className="space-y-4">
      <Card size="compact" className="gap-3 p-5">
        <p className="text-xs font-semibold text-muted-foreground">
          {t("title")}
        </p>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-semibold tabular-nums text-foreground">
            {profileScore.percentage}%
          </span>
        </div>
        <span className="block h-1.5 rounded-full bg-muted">
          <span
            className="block h-full rounded-full bg-foreground"
            style={{ width: `${Math.max(3, profileScore.percentage)}%` }}
          />
        </span>
        <p className="text-sm text-muted-foreground tabular-nums">
          {summary.critical + summary.warning > 0
            ? t("findings_count", {
                critical: summary.critical,
                warning: summary.warning,
              })
            : t("all_clear")}
        </p>
      </Card>

      {open.length > 0 ? (
        <Card size="compact" className="gap-0 p-0">
          <ul className="divide-y divide-border max-lg:[&>li:nth-child(n+4)]:hidden">
            {open.map((signal) => {
              const style = SEVERITY_STYLES[signal.severity];
              const Icon = style.icon;
              const href = fixHref(signal, locationId);
              return (
                <li key={signal.id} className="flex items-start gap-3 p-4">
                  <Icon
                    className={cn("mt-0.5 size-4 shrink-0", style.text)}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">
                      {t(key(signal.id))}
                    </p>
                    {href !== null ? (
                      <a
                        href={href}
                        className="mt-1 inline-block text-xs font-medium text-brand hover:underline"
                      >
                        {t("action_fix")}
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
