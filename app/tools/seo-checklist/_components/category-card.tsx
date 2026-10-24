"use client";

import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatSeoChecklistTemplate } from "@/lib/seo-checklist-ui";
import { ChecklistItem } from "./checklist-item";
import type { ChecklistCategory } from "./checklist-categories";
import type { SeoChecklistCopy } from "./types";

interface CategoryCardProps {
  category: ChecklistCategory;
  copy: SeoChecklistCopy;
  checkedItems: Set<string>;
  expandedItems: Set<string>;
  isCollapsed: boolean;
  onToggleCategory: () => void;
  onToggleItem: (id: string) => void;
  onToggleHowTo: (id: string) => void;
}

export function CategoryCard({
  category,
  copy,
  checkedItems,
  expandedItems,
  isCollapsed,
  onToggleCategory,
  onToggleItem,
  onToggleHowTo,
}: CategoryCardProps): React.ReactElement {
  const Icon = category.icon;
  const catChecked = category.items.filter((item) =>
    checkedItems.has(item.id),
  ).length;
  const catPct = Math.round((catChecked / category.items.length) * 100);
  const catColor =
    catPct >= 66
      ? "text-success"
      : catPct >= 33
        ? "text-warning"
        : catPct > 0
          ? "text-danger"
          : "text-muted-foreground";

  return (
    <Card size="compact" className="overflow-hidden">
      {/* Category Header */}
      <Button
        onClick={onToggleCategory}
        variant="ghost"
        size="auto"
        className="flex items-center px-5 py-4 w-full justify-between whitespace-normal rounded-lg text-start font-normal"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center">
            <Icon className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="text-left">
            <span className="font-medium text-foreground block">
              {category.title}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatSeoChecklistTemplate(copy.completed, {
                done: catChecked,
                total: category.items.length,
              })}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-sm font-medium ${catColor}`}>{catPct}%</span>
          {isCollapsed ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          )}
        </div>
      </Button>

      {/* Category Progress Bar */}
      <div className="px-5 pb-1">
        <div className="w-full h-1 bg-muted rounded-full overflow-hidden">
          <motion.div
            className={`h-full rounded-full ${
              catPct >= 66
                ? "bg-success-bg"
                : catPct >= 33
                  ? "bg-warning-bg"
                  : "bg-danger-bg"
            }`}
            animate={{ width: `${catPct}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      {/* Items */}
      <AnimatePresence>
        {!isCollapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="divide-y divide-border">
              {category.items.map((item) => (
                <ChecklistItem
                  key={item.id}
                  item={item}
                  isChecked={checkedItems.has(item.id)}
                  isExpanded={expandedItems.has(item.id)}
                  howToTitle={copy.howTo}
                  howToPrefix={copy.howToPrefix}
                  onToggle={() => {
                    onToggleItem(item.id);
                  }}
                  onToggleHowTo={() => {
                    onToggleHowTo(item.id);
                  }}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
