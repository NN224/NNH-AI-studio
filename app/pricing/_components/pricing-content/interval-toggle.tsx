"use client";

import { Button } from "@/components/ui/button";
import { type BillingInterval } from "@/lib/config/subscription-plans";
import { ProPlanCardProps } from "./pricing-content-shared";

export function IntervalToggle({
  interval,
  onIntervalChange,
  t,
}: Pick<
  ProPlanCardProps,
  "interval" | "onIntervalChange" | "t"
>): React.ReactElement {
  const options: { value: BillingInterval; label: string }[] = [
    { value: "month", label: t("billing_monthly") },
    { value: "year", label: t("billing_yearly") },
  ];

  return (
    <div role="radiogroup" className="inline-flex gap-1 text-xs font-medium">
      {options.map((option) => (
        <Button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={interval === option.value}
          aria-pressed={interval === option.value}
          onClick={() => onIntervalChange(option.value)}
          variant="outline"
          size="xs"
        >
          {option.label}
          {option.value === "year" && (
            <span className="ms-1 opacity-80">({t("yearly_save")})</span>
          )}
        </Button>
      ))}
    </div>
  );
}
