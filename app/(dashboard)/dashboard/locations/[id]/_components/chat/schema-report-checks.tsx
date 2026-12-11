"use client";

import { useTranslations } from "next-intl";
import { AlertTriangle, Info, Wrench, type LucideIcon } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { IconChip, type IconChipTone } from "@/components/ui/icon-chip";
import type {
  SchemaIssue,
  SchemaIssueLevel,
} from "@/lib/assistant/reports/schema-checks";
import type { EventIssue } from "@/lib/assistant/reports/event-types";

// Same status tokens as the audit report: errors red, warnings amber, notes blue.
const LEVELS: ReadonlyArray<{
  level: SchemaIssueLevel;
  titleKey: "schema_errors_title" | "schema_warnings_title" | "schema_notes_title";
  icon: LucideIcon;
  tone: IconChipTone;
}> = [
  { level: "error", titleKey: "schema_errors_title", icon: AlertTriangle, tone: "danger" },
  { level: "warning", titleKey: "schema_warnings_title", icon: Wrench, tone: "warning" },
  { level: "info", titleKey: "schema_notes_title", icon: Info, tone: "info" },
];

interface SchemaReportChecksProps {
  locationId: string;
  issues: ReadonlyArray<SchemaIssue | EventIssue>;
  /** Offer the Profile tab link; events link to it only when the profile is what needs fixing. */
  profileLink?: boolean;
}

/** Errors, then warnings, then notes; each group only when it has items. */
export function SchemaReportChecks({
  locationId,
  issues,
  profileLink = true,
}: SchemaReportChecksProps): React.JSX.Element | null {
  const t = useTranslations("assistant_reports");
  if (issues.length === 0) return null;
  const needsProfile = profileLink && issues.some((issue) => issue.level !== "info");

  return (
    <div className="space-y-4">
      {LEVELS.map(({ level, titleKey, icon, tone }) => {
        const items = issues.filter((issue) => issue.level === level);
        if (items.length === 0) return null;
        return (
          <section key={level} className="rounded-lg border border-border p-4">
            <h3 dir="auto" className="text-sm font-medium text-ui-9">
              {t(titleKey)}
            </h3>
            <ul className="mt-2 space-y-2">
              {items.map((issue) => (
                <li key={issue.key} className="flex items-start gap-2">
                  <IconChip icon={icon} tone={tone} size="sm" />
                  <p dir="auto" className="pt-1 text-sm text-ui-8">
                    {t(`schema_issue_${issue.key}`)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {needsProfile && (
        <Button asChild variant="outline" size="sm" className="print:hidden">
          <Link href={`/dashboard/locations/${locationId}/profile`}>
            {t("open_profile")}
          </Link>
        </Button>
      )}
    </div>
  );
}
