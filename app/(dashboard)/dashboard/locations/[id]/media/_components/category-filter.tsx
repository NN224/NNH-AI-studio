"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { CATEGORIES, type MediaCategoryKey, type MediaRow } from "./types";
import { cn } from "@/lib/utils";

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
            variant={isActive ? "default" : "outline"}
            size="sm"
            onClick={() => onSelectCategory(cat.key)}
            className={cn(
              "rounded-full text-xs font-medium transition-all gap-1.5 h-8 px-3 shrink-0",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
                : "bg-zinc-900/60 border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800",
            )}
          >
            <span>{t(cat.labelKey)}</span>
            <span
              className={cn(
                "text-[10px] px-1.5 py-0.2 rounded-full",
                isActive
                  ? "bg-white/20 text-white"
                  : "bg-zinc-800 text-zinc-400",
              )}
            >
              {count}
            </span>
          </Button>
        );
      })}
    </div>
  );
}
