"use client";

import { useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  AlertTriangle,
  Check,
  Info,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconChip, type IconChipTone } from "@/components/ui/icon-chip";
import { cn } from "@/lib/utils";
import {
  auditActionLabel,
  auditFindingText,
} from "@/lib/assistant/reports/audit-text";
import type {
  AuditAction,
  AuditAreaId,
  AuditFinding,
  AuditPrompt,
  AuditReportContent,
  AuditSeverity,
} from "@/lib/assistant/reports/types";

// What a finding's severity looks like: the status tokens, as on every tab.
export const SEVERITY_LOOK: Record<
  AuditSeverity,
  { icon: LucideIcon; tone: IconChipTone }
> = {
  high: { icon: AlertTriangle, tone: "danger" },
  medium: { icon: Wrench, tone: "warning" },
  info: { icon: Info, tone: "info" },
  good: { icon: Check, tone: "success" },
};

const SEVERITY_ORDER: readonly AuditSeverity[] = ["high", "medium", "info"];

type AreaFinding = AuditFinding & { area: AuditAreaId };

const TAB_PATH: Record<Extract<AuditAction, { kind: "tab" }>["tab"], string> = {
  profile: "profile",
  reviews: "reviews",
  posts: "posts",
  listings: "listings",
  performance: "insights?tab=performance",
  assistant: "assistant",
};

// Each chat prompt reuses the quick action's wording (agent namespace).
const PROMPT_KEY: Record<AuditPrompt, string> = {
  write_post: "prompt_weekend_post",
};

interface AuditReportBodyProps {
  locationId: string;
  content: AuditReportContent;
}

/** One figure of a report; the review analysis uses it too. */
export function Tile({
  value,
  label,
  tone,
}: {
  value: string;
  label: string;
  tone?: string;
}): React.JSX.Element {
  return (
    <div className={cn("rounded-xl border border-border p-4", tone)}>
      <p className="text-2xl font-semibold text-ui-12 tabular-nums">{value}</p>
      <p dir="auto" className="mt-0.5 text-xs text-ui-7">
        {label}
      </p>
    </div>
  );
}

/** The link of an audit or plan action. */
export function useActionHref(
  locationId: string,
): (action: AuditAction) => string {
  const tAgent = useTranslations("agent");
  const base = `/dashboard/locations/${locationId}`;
  return (action) =>
    action.kind === "tab"
      ? `${base}/${TAB_PATH[action.tab]}`
      : // The chat's ?prompt= fills the composer without sending (prompt-param.ts).
        `${base}/assistant?prompt=${encodeURIComponent(tAgent(PROMPT_KEY[action.prompt]))}`;
}

function AttentionRow({
  finding,
  hrefOf,
}: {
  finding: AreaFinding;
  hrefOf: (action: AuditAction) => string;
}): React.JSX.Element | null {
  const t = useTranslations("assistant_reports");
  const text = auditFindingText(finding, t);
  if (text === null) return null;
  const look = SEVERITY_LOOK[finding.severity];
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3 break-inside-avoid">
      <IconChip icon={look.icon} tone={look.tone} size="sm" />
      <div className="min-w-48 flex-1">
        <p className="text-xs text-ui-6">
          {t(`audit_area_${finding.area}`)} ·{" "}
          {t(`audit_severity_${finding.severity}`)}
        </p>
        <p dir="auto" className="text-sm font-medium text-ui-11">
          {text}
        </p>
      </div>
      {finding.action !== undefined && (
        <Button asChild variant="soft" size="sm" className="print:hidden">
          <Link href={hrefOf(finding.action)}>
            {auditActionLabel(finding.action, t)}
          </Link>
        </Button>
      )}
    </li>
  );
}

function GoodRow({
  finding,
}: {
  finding: AuditFinding;
}): React.JSX.Element | null {
  const t = useTranslations("assistant_reports");
  const text = auditFindingText(finding, t);
  if (text === null) return null;
  return (
    <li className="flex items-start gap-2 text-sm text-ui-9">
      <Check
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-success"
      />
      <span dir="auto">{text}</span>
    </li>
  );
}

/** Profile audit: the counts, what needs attention first, then what is in good shape per area. */
export function AuditReportBody({
  locationId,
  content,
}: AuditReportBodyProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const hrefOf = useActionHref(locationId);

  if (content.areas.length === 0) {
    return (
      <p dir="auto" className="text-sm text-ui-7">
        {t("audit_empty")}
      </p>
    );
  }

  const all: AreaFinding[] = content.areas.flatMap((area) =>
    area.findings.map((finding) => ({ ...finding, area: area.id })),
  );
  const attention = SEVERITY_ORDER.flatMap((severity) =>
    all.filter((finding) => finding.severity === severity),
  );
  const toFix = all.filter(
    (f) => f.severity === "high" || f.severity === "medium",
  ).length;
  const goodAreas = content.areas
    .map((area) => ({
      id: area.id,
      findings: area.findings.filter((f) => f.severity === "good"),
    }))
    .filter((area) => area.findings.length > 0);
  const goodCount = all.length - attention.length;

  return (
    <div className="space-y-6">
      <p dir="auto" className="text-sm text-ui-8">
        {t("audit_intro")}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {content.completeness !== null && (
          <Tile
            value={`${content.completeness}%`}
            label={t("audit_tile_completeness")}
          />
        )}
        <Tile
          value={String(toFix)}
          label={t("audit_tile_fix")}
          tone={toFix > 0 ? "border-transparent bg-danger-bg/10" : undefined}
        />
        <Tile
          value={String(attention.length - toFix)}
          label={t("audit_tile_notes")}
        />
        <Tile
          value={String(goodCount)}
          label={t("audit_tile_good")}
          tone="border-transparent bg-success-bg/10"
        />
      </div>

      <section>
        <h3 dir="auto" className="mb-2 text-base font-semibold text-ui-12">
          {t("audit_section_attention")}
        </h3>
        {attention.length === 0 ? (
          <p dir="auto" className="text-sm text-ui-8">
            {t("audit_nothing_to_fix")}
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {attention.map((finding) => (
              <AttentionRow
                key={`${finding.area}-${finding.id}`}
                finding={finding}
                hrefOf={hrefOf}
              />
            ))}
          </ul>
        )}
      </section>

      {goodAreas.length > 0 && (
        <section>
          <h3 dir="auto" className="mb-3 text-base font-semibold text-ui-12">
            {t("audit_section_good")}
          </h3>
          <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {goodAreas.map((area) => (
              <div key={area.id} className="break-inside-avoid">
                <h4 dir="auto" className="mb-2 text-sm font-medium text-ui-9">
                  {t(`audit_area_${area.id}`)}
                </h4>
                <ul className="space-y-1.5">
                  {area.findings.map((finding) => (
                    <GoodRow key={finding.id} finding={finding} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
