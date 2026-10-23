"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
    <div
      role="radiogroup"
      className="inline-flex rounded-full border bg-muted/50 p-1 text-xs font-medium"
    >
      {options.map((option) => (
        <Button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={interval === option.value}
          onClick={() => onIntervalChange(option.value)}
          variant="outline"
          size="xs"
          className={cn(
            interval === option.value &&
              "border-primary/40 bg-primary/10 text-primary",
          )}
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
