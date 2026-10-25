import type React from "react";
import { Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SEARCH_TERMS } from "./sample-data";

export function SearchTermsCard(): React.ReactElement {
  return (
    <Card size="compact" className="gap-4 p-5">
      <p className="text-xs font-semibold text-muted-foreground">
        What people search
      </p>
      <ul className="space-y-3">
        {SEARCH_TERMS.map((t) => (
          <li
            key={t.term}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">{t.term}</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {t.impressions} a month
              </p>
            </div>
            {t.inProfile ? (
              <span className="flex shrink-0 items-center gap-1 text-xs text-success">
                <Check className="size-3.5" aria-hidden="true" /> In your
                profile
              </span>
            ) : (
              <span className="flex shrink-0 items-center gap-2 text-xs">
                <span className="text-muted-foreground">Missing</span>
                <a
                  href="#"
                  aria-label={`Add ${t.term} to your profile`}
                  className="font-medium text-brand underline-offset-2 hover:underline"
                >
                  Add
                </a>
              </span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
