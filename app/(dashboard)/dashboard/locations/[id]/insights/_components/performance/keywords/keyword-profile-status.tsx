"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Whether a search term already appears in the profile; with a way to add it when it does not. */
export function KeywordProfileStatus({
  found,
  addHref,
}: {
  found: boolean;
  /** Where to add the term; null for terms we do not suggest adding. */
  addHref: string | null;
}): React.JSX.Element {
  const t = useTranslations("insights");
  if (found) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-success">
        <Check className="h-3 w-3" aria-hidden="true" />
        {t("keyword_in_profile")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
      {t("keyword_not_in_profile")}
      {addHref !== null && (
        <Button variant="outline" size="xs" asChild>
          <Link href={addHref}>
            <Plus className="h-3 w-3" aria-hidden="true" />
            {t("keyword_add")}
          </Link>
        </Button>
      )}
    </span>
  );
}
