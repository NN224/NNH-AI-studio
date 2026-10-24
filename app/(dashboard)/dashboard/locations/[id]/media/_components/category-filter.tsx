"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { CATEGORIES, type MediaCategoryKey, type MediaRow } from "./types";

interface CategoryFilterProps {
  items: MediaRow[];
  activeCategory: MediaCategoryKey;
  onSelectCategory: (category: MediaCategoryKey) => void;
}

export function CategoryFilter({
  items,
  activeCategory,
  onSelectCategory,
}: CategoryFilterProps): React.JSX.Element {
  const t = useTranslations("media_tab");

  // Compute counts per category
  const countMap: Record<string, number> = {
    ALL: items.length,
  };

  for (const item of items) {
    const cat = item.category?.toUpperCase() ?? "ADDITIONAL";
    countMap[cat] = (countMap[cat] ?? 0) + 1;
  }

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
      {CATEGORIES.map((cat) => {
        const count = countMap[cat.key] ?? 0;
        const isActive = activeCategory === cat.key;

        // Skip categories with 0 items unless it's ALL or the currently active category
        if (count === 0 && cat.key !== "ALL" && !isActive) {
          return null;
        }

        return (
          <Button
            key={cat.key}
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={isActive}
            onClick={() => onSelectCategory(cat.key)}
            className="gap-1.5 shrink-0"
          >
            <span>{t(cat.labelKey)}</span>
            <span className="text-2xs text-muted-foreground tabular-nums">
              {count}
            </span>
          </Button>
        );
      })}
    </div>
  );
}
