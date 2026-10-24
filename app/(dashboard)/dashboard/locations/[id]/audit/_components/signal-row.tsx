import type React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CircleHelp,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import type { AuditSignal, AuditSeverity } from "@/lib/audit/signals";

/** Severity is carried by the icon, the detail colour and a screen-reader label, never a box. */
export const SEVERITY_STYLES: Record<
  AuditSeverity,
  { icon: typeof AlertTriangle; text: string }
> = {
  critical: { icon: XCircle, text: "text-danger" },
  warning: { icon: AlertTriangle, text: "text-warning" },
  ok: { icon: CheckCircle2, text: "text-success" },
  unknown: { icon: CircleHelp, text: "text-muted-foreground" },
};

/** Worst first — the ranking is the product. */
export const SEVERITY_ORDER: Record<AuditSeverity, number> = {
  critical: 0,
  warning: 1,
  unknown: 2,
  ok: 3,
};

interface SignalRowProps {
  signal: AuditSignal;
  label: string;
  hint: string;
  detail: string;
  severityLabel: string;
  actionHref: string | null;
  actionLabel: string;
}

export function SignalRow({
  signal,
  label,
  hint,
  detail,
  severityLabel,
  actionHref,
  actionLabel,
}: SignalRowProps): React.JSX.Element {
  const style = SEVERITY_STYLES[signal.severity];
  const Icon = style.icon;

  return (
    <Card size="compact" className="flex-row items-start gap-3">
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", style.text)} />
      <span className="sr-only">{severityLabel}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-sm font-medium text-foreground">{label}</span>
          <span
            className={cn("text-sm font-semibold tabular-nums", style.text)}
          >
            {detail}
          </span>
        </div>
        {signal.severity !== "ok" && (
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {hint}
          </p>
        )}
        {actionHref !== null && (
          <div className="mt-2.5 flex justify-end">
            <FixLink href={actionHref} label={actionLabel} />
          </div>
        )}
      </div>
    </Card>
  );
}

/** The "Fix" link under a finding: brand text, the page's one action colour. */
export function FixLink({
  href,
  label,
}: {
  href: string;
  label: string;
}): React.JSX.Element {
  return (
    <Link
      href={href}
      className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-brand hover:underline"
    >
      <span>{label}</span>
      <ArrowUpRight className="h-3 w-3 rtl:-scale-x-100" />
    </Link>
  );
}
