"use client";

import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { useState, useMemo, useCallback } from "react";
import type React from "react";
import { motion } from "framer-motion";
import { useLocale } from "next-intl";
import { getSeoChecklistUiCopy } from "@/lib/seo-checklist-ui";
import { CategoryCard } from "./_components/category-card";
import { getCategories, TOTAL_ITEMS } from "./_components/checklist-categories";
import { SeoChecklistCtaCard } from "./_components/seo-checklist-cta-card";
import { generateChecklistPdf } from "./_components/generate-checklist-pdf";
import { SeoChecklistHero } from "./_components/seo-checklist-hero";
import { ProgressCard } from "./_components/progress-card";
import { ResetConfirmModal } from "./_components/reset-confirm-modal";
import { useChecklistStorage } from "./_components/use-checklist-storage";

export function SeoChecklistClient(): React.ReactElement {
  const locale = useLocale();
  const contentLocale = locale === "ar" ? "ar" : "en";
  const copy = getSeoChecklistUiCopy(contentLocale);
  const categories = useMemo(
    () => getCategories(contentLocale),
    [contentLocale],
  );
  const { checkedItems, setCheckedItems } = useChecklistStorage();
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(
    new Set(),
  );
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const overallProgress = useMemo(
    () => Math.round((checkedItems.size / TOTAL_ITEMS) * 100),
    [checkedItems],
  );

  const toggleItem = useCallback(
    (id: string) => {
      setCheckedItems((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [setCheckedItems],
  );

  const toggleHowTo = useCallback((id: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleCategory = useCallback((id: string) => {
    setCollapsedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleReset = useCallback(() => {
    setCheckedItems(new Set());
    setExpandedItems(new Set());
    setShowResetConfirm(false);
  }, [setCheckedItems]);

  const handleExportPdf = useCallback(() => {
    // jsPDF's built-in fonts cannot shape Arabic; the browser's print-to-PDF can.
    if (contentLocale === "ar") {
      window.print();
      return;
    }
    void generateChecklistPdf(checkedItems, locale);
  }, [checkedItems, locale, contentLocale]);

  return (
    <>
      <SeoChecklistHero copy={copy} />
      <SectionFrame className="py-12 lg:py-16">
        <motion.div
          className="max-w-3xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* Overall Progress */}
          <ProgressCard
            copy={copy}
            checkedCount={checkedItems.size}
            overallProgress={overallProgress}
            onExportPdf={handleExportPdf}
            onResetClick={() => {
              setShowResetConfirm(true);
            }}
          />

          {/* Categories */}
          <div className="space-y-4">
            {categories.map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
                copy={copy}
                checkedItems={checkedItems}
                expandedItems={expandedItems}
                isCollapsed={collapsedCategories.has(category.id)}
                onToggleCategory={() => toggleCategory(category.id)}
                onToggleItem={toggleItem}
                onToggleHowTo={toggleHowTo}
              />
            ))}
          </div>

          {/* CTA Section */}
          <SeoChecklistCtaCard copy={copy} />

          {/* Reset Confirmation Modal */}
          <ResetConfirmModal
            open={showResetConfirm}
            copy={copy}
            onConfirm={handleReset}
            onCancel={() => {
              setShowResetConfirm(false);
            }}
          />
        </motion.div>
      </SectionFrame>
    </>
  );
}
