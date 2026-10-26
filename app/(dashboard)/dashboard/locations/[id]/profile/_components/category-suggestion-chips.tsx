import type React from "react";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { CategorySuggestion } from "@/lib/profile/category-suggestions";

interface CategorySuggestionChipsProps {
  suggestions: readonly CategorySuggestion[];
  onAdd: (suggestion: CategorySuggestion) => void;
}

/** One-click suggested categories, each with the real reason under it. */
export function CategorySuggestionChips({
  suggestions,
  onAdd,
}: CategorySuggestionChipsProps): React.JSX.Element | null {
  const t = useTranslations("profile_page");
  if (suggestions.length === 0) return null;
  const reasonOf = (s: CategorySuggestion): string =>
    s.reason.kind === "search"
      ? t("suggestion_reason.search", { term: s.reason.detail })
      : s.reason.kind === "attribute"
        ? t(`suggestion_reason.attribute.${s.reason.detail}`)
        : t("suggestion_reason.related");
  return (
    <div className="mt-2 space-y-2">
      <p className="text-xs font-medium text-muted-foreground">
        {t("suggested_categories_title")}
      </p>
      <ul className="flex flex-wrap gap-2">
        {suggestions.map((s) => (
          <li key={s.name} className="flex flex-col items-start gap-1">
            <Button variant="outline" size="xs" onClick={() => onAdd(s)}>
              <Plus aria-hidden="true" className="size-3" />
              {s.displayName}
            </Button>
            <span className="max-w-48 text-2xs text-muted-foreground">
              {reasonOf(s)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
