import type React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/card";
import type { MatchedSearchTerm } from "@/lib/overview/match-search-terms";

interface SearchTermsCardProps {
  locationId: string;
  terms: MatchedSearchTerm[] | null;
}

export async function SearchTermsCard({
  locationId,
  terms,
}: SearchTermsCardProps): Promise<React.JSX.Element | null> {
  if (terms === null || terms.length === 0) {
    return null;
  }
  const t = await getTranslations("overview_search_terms");

  return (
    <Card size="compact" className="gap-4 p-5">
      <p className="text-xs font-semibold text-muted-foreground">
        {t("title")}
      </p>
      <ul className="space-y-3">
        {terms.map((term) => (
          <li
            key={term.keyword}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">{term.keyword}</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {t("per_month", {
                  count:
                    term.isBelowThreshold === true
                      ? "<15"
                      : term.impressions.toLocaleString(),
                })}
              </p>
            </div>
            {term.foundIn.length > 0 ? (
              <span className="flex shrink-0 items-center gap-1 text-xs text-success">
                <Check className="size-3.5" aria-hidden="true" />{" "}
                {t("in_profile")}
              </span>
            ) : (
              <span className="flex shrink-0 items-center gap-2 text-xs">
                <span className="text-muted-foreground">{t("missing")}</span>
                <Link
                  href={`/dashboard/locations/${locationId}/profile#description`}
                  aria-label={t("add_aria", { term: term.keyword })}
                  className="font-medium text-brand underline-offset-2 hover:underline"
                >
                  {t("add")}
                </Link>
              </span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
