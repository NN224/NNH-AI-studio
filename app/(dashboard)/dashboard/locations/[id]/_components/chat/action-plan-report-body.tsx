"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  MessageSquareWarning,
  Repeat,
  ThumbsUp,
  type LucideIcon,
} from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { IconChip, type IconChipTone } from "@/components/ui/icon-chip";
import { auditActionLabel } from "@/lib/assistant/reports/audit-text";
import {
  actionPlanCounts,
  actionPlanNotes,
  actionPlanWhyText,
  planMonthHeading,
  planMonths,
  type PlanMonth,
} from "@/lib/assistant/reports/action-plan-text";
import type {
  ActionPlanContent,
  ActionPlanItem,
  ActionPlanWhy,
  AuditAction,
} from "@/lib/assistant/reports/types";
import { SEVERITY_LOOK, Tile, useActionHref } from "./audit-report-body";

interface ActionPlanReportBodyProps {
  locationId: string;
  content: ActionPlanContent;
}

// The chip says where an action comes from: an audit finding keeps its severity colour, guest
// complaints amber, praise green, routines brand orange.
function lookOf(why: ActionPlanWhy): { icon: LucideIcon; tone: IconChipTone } {
  switch (why.kind) {
    case "audit":
      return SEVERITY_LOOK[why.finding.severity];
    case "complaint":
      return { icon: MessageSquareWarning, tone: "warning" };
    case "praise":
      return { icon: ThumbsUp, tone: "success" };
    case "routine":
      return { icon: Repeat, tone: "brand" };
  }
}

function PlanAction({
  item,
  hrefOf,
}: {
  item: ActionPlanItem;
  hrefOf: (action: AuditAction) => string;
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const look = lookOf(item.why);
  // A code-added action's title is already the finding's sentence.
  const why = item.added ? null : actionPlanWhyText(item.why, t);
  return (
    <li className="flex flex-wrap items-start gap-x-3 gap-y-2 p-3 break-inside-avoid">
      <IconChip icon={look.icon} tone={look.tone} size="sm" />
      <div className="min-w-48 flex-1 space-y-1">
        <p dir="auto" className="text-sm font-medium text-ui-11">
          {item.title}
        </p>
        {item.detail !== "" && (
          <p dir="auto" className="text-sm leading-relaxed text-ui-8">
            {item.detail}
          </p>
        )}
        {why !== null && (
          <p dir="auto" className="text-xs text-ui-6">
            {t("action_plan_why", { why })}
          </p>
        )}
      </div>
      <Button asChild variant="soft" size="sm" className="print:hidden">
        <Link href={hrefOf(item.action)}>
          {auditActionLabel(item.action, t)}
        </Link>
      </Button>
    </li>
  );
}

function MonthSection({
  month,
  hrefOf,
}: {
  month: PlanMonth;
  hrefOf: (action: AuditAction) => string;
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  return (
    <section>
      <h3 dir="auto" className="mb-2 text-base font-semibold text-ui-12">
        {planMonthHeading(month, t, locale)}
      </h3>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {month.items.map((item) => (
          <PlanAction
            key={`${item.source}-${item.month}`}
            item={item}
            hrefOf={hrefOf}
          />
        ))}
      </ul>
    </section>
  );
}

/** 90-day plan: what it is, the counts, then each month's actions with their reason. */
export function ActionPlanReportBody({
  locationId,
  content,
}: ActionPlanReportBodyProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const hrefOf = useActionHref(locationId);
  const months = planMonths(content);
  const counts = actionPlanCounts(content);

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <p dir="auto" className="text-sm text-ui-8">
          {t("action_plan_intro")}
        </p>
        {actionPlanNotes(content, t).map((note) => (
          <p key={note} dir="auto" className="text-xs text-ui-6">
            {note}
          </p>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile
          value={String(content.items.length)}
          label={t("action_plan_tile_actions")}
          tone="border-transparent bg-primary/10"
        />
        <Tile
          value={String(months.length)}
          label={t("action_plan_tile_months")}
        />
        <Tile
          value={String(counts.sourced)}
          label={t("action_plan_tile_sourced")}
        />
        <Tile
          value={String(counts.routines)}
          label={t("action_plan_tile_routines")}
        />
      </div>
      {months.map((month) => (
        <MonthSection key={month.month} month={month} hrefOf={hrefOf} />
      ))}
    </div>
  );
}
