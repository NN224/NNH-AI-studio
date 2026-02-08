"use client";

import { Map, Phone, Globe, CalendarDays } from "lucide-react";
import { cn, formatLocaleNumber } from "@/lib/utils";
import { useTranslations, useLocale } from "next-intl";
import type { PeriodComparison } from "@/lib/google/types/performance";

// ============================================================================
// Types
// ============================================================================

interface ActionItemProps {
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  value: number;
  label: string;
  change: number;
  locale: string;
}

// ============================================================================
// Sub-components
// ============================================================================

function ActionItem({
  icon: Icon,
  iconBg,
  iconColor,
  value,
  label,
  change,
  locale,
}: ActionItemProps): React.JSX.Element {
  const isPositive = change >= 0;

  return (
    <div className="text-center p-3 lg:p-4 bg-zinc-800/30 rounded-xl">
      <div
        className={cn(
          "w-10 h-10 lg:w-12 lg:h-12 rounded-xl flex items-center justify-center mx-auto mb-2 lg:mb-3",
          iconBg,
        )}
      >
        <Icon className={cn("w-5 h-5 lg:w-6 lg:h-6", iconColor)} />
      </div>
      <p className="text-lg lg:text-2xl font-bold text-white">
        {value > 0 ? formatLocaleNumber(value, locale) : "—"}
      </p>
      <p className="text-xs text-zinc-500 mb-1">{label}</p>
      {value > 0 && change !== 0 && (
        <span
          className={`text-xs font-medium ${isPositive ? "text-emerald-400" : "text-red-400"}`}
        >
          {isPositive ? "+" : ""}
          {Math.round(change)}%
        </span>
      )}
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

interface CustomerInteractionsProps {
  comparison: PeriodComparison | null;
}

export function CustomerInteractions({
  comparison,
}: CustomerInteractionsProps): React.JSX.Element | null {
  const t = useTranslations("overview_page");
  const locale = useLocale();

  if (!comparison) return null;

  const { currentPeriod, changes } = comparison;

  const actions = [
    {
      icon: Map,
      iconBg: "bg-emerald-500/20",
      iconColor: "text-emerald-400",
      value: currentPeriod.actions.directions,
      label: t("action_directions"),
      change: changes.actions.directions,
    },
    {
      icon: Phone,
      iconBg: "bg-blue-500/20",
      iconColor: "text-blue-400",
      value: currentPeriod.actions.calls,
      label: t("action_calls"),
      change: changes.actions.calls,
    },
    {
      icon: Globe,
      iconBg: "bg-purple-500/20",
      iconColor: "text-purple-400",
      value: currentPeriod.actions.website,
      label: t("action_website"),
      change: changes.actions.website,
    },
    {
      icon: CalendarDays,
      iconBg: "bg-amber-500/20",
      iconColor: "text-amber-400",
      value: currentPeriod.actions.bookings,
      label: t("action_bookings"),
      change: changes.actions.bookings,
    },
  ];

  return (
    <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-5 lg:p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold text-sm">
          {t("customer_interactions")}
        </h3>
        <span className="text-zinc-500 text-xs">{t("last_7_days")}</span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {actions.map((action) => (
          <ActionItem
            key={action.label}
            icon={action.icon}
            iconBg={action.iconBg}
            iconColor={action.iconColor}
            value={action.value}
            label={action.label}
            change={action.change}
            locale={locale}
          />
        ))}
      </div>
    </div>
  );
}
