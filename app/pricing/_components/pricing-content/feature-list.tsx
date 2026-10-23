"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Translate, PlanFeature } from "./pricing-content-shared";

export function FeatureList({
  features,
  accent,
  t,
}: {
  features: PlanFeature[];
  accent: boolean;
  t?: Translate;
}): React.ReactElement {
  return (
    <ul className="space-y-3">
      {features.map((feature) => (
        <li key={feature.text} className="flex items-start gap-3 text-sm">
          {feature.included ? (
            <Check
              className={cn(
                "w-4 h-4 mt-0.5 flex-shrink-0",
                accent || feature.highlight === true
                  ? "text-primary"
                  : "text-green-500",
              )}
            />
          ) : (
            <X className="w-4 h-4 mt-0.5 flex-shrink-0 text-muted-foreground/40" />
          )}
          <span
            className={cn(
              "flex-1 flex items-center justify-between gap-2",
              feature.included
                ? feature.highlight === true
                  ? "text-foreground font-medium"
                  : "text-foreground"
                : "text-muted-foreground/60",
            )}
          >
            <span>{feature.text}</span>
            {feature.comingSoon && t && (
              <span className="text-2xs font-medium px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground border shrink-0">
                {t("coming_soon")}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
