import type React from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { AlertCircle, ArrowRight, Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconChip, type IconChipTone } from "@/components/ui/icon-chip";
import type { HubVerdict } from "@/lib/overview/hub-verdicts";

function VerdictPill({ verdict }: { verdict: HubVerdict }): React.JSX.Element {
  const t = useTranslations("overview_hub");
  const good = verdict === "good";
  const Icon = good ? Check : AlertCircle;
  return (
    <span
      className={
        good
          ? "inline-flex items-center gap-1 rounded-full bg-success-bg/15 px-2.5 py-1 text-xs font-medium text-success"
          : "inline-flex items-center gap-1 rounded-full bg-warning-bg/15 px-2.5 py-1 text-xs font-medium text-warning"
      }
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {good ? t("pill_good") : t("pill_attention")}
    </span>
  );
}

/** A missing item or finding: the same warning row on every card. */
export function WarningRow({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <li className="flex items-center gap-2 rounded-md border border-warning-border/40 bg-warning-bg/10 px-2.5 py-1.5 text-sm text-warning">
      <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
      {children}
    </li>
  );
}

interface OverviewCardProps {
  icon: LucideIcon;
  /** The colour of the header icon: what the card is about. */
  tone?: IconChipTone;
  title: string;
  verdict?: HubVerdict;
  sentence?: string;
  buttonLabel: string;
  href: string;
  /** The one orange button on the page. */
  primary?: boolean;
  children?: React.ReactNode;
}

export function OverviewCard({
  icon,
  tone = "brand",
  title,
  verdict,
  sentence,
  buttonLabel,
  href,
  primary = false,
  children,
}: OverviewCardProps): React.JSX.Element {
  return (
    <Card size="compact" className="h-full gap-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-sm font-semibold">
          <IconChip icon={icon} tone={tone} size="sm" />
          {title}
        </h2>
        {verdict ? <VerdictPill verdict={verdict} /> : null}
      </div>
      {sentence ? (
        <p className="text-base font-medium leading-snug">{sentence}</p>
      ) : null}
      <div className="space-y-3">{children}</div>
      <Button
        asChild
        variant={primary ? "default" : "soft"}
        className="mt-auto w-full"
      >
        <Link href={href}>
          {buttonLabel}
          <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
        </Link>
      </Button>
    </Card>
  );
}
