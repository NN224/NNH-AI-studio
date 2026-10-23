"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  Globe,
  Settings,
  Star,
  MapPin,
  FileText,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronUp,
  Download,
  RotateCcw,
  ArrowRight,
  Sparkles,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useLocale } from "next-intl";
import {
  formatSeoChecklistTemplate,
  getSeoChecklistUiCopy,
} from "@/lib/seo-checklist-ui";
import {
  getChecklistContent,
  type ChecklistCategoryContent,
  type ChecklistCategoryId,
} from "@/lib/tools-data/seo-checklist-items";
import { formatLocaleDate } from "@/lib/utils";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

interface ChecklistCategory extends ChecklistCategoryContent {
  icon: React.ComponentType<{ className?: string }>;
}

const CATEGORY_ICONS: Record<
  ChecklistCategoryId,
  React.ComponentType<{ className?: string }>
> = {
  gbp: Building2,
  onpage: Globe,
  technical: Settings,
  reviews: Star,
  citations: MapPin,
  content: FileText,
};

function getCategories(locale: string): ChecklistCategory[] {
  return getChecklistContent(locale).map((category) => ({
    ...category,
    icon: CATEGORY_ICONS[category.id],
  }));
}

const TOTAL_ITEMS = getChecklistContent("en").reduce(
  (sum, cat) => sum + cat.items.length,
  0,
);

const STORAGE_KEY = "nnh-seo-checklist";

// ═══════════════════════════════════════════════════════════════
// PDF GENERATION
// ═══════════════════════════════════════════════════════════════

async function generateChecklistPdf(
  checkedItems: Set<string>,
  locale: string,
): Promise<void> {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;
  const contentLocale = locale === "ar" ? "ar" : "en";
  const copy = getSeoChecklistUiCopy(contentLocale);

  // Header
  doc.setFillColor(15, 15, 15);
  doc.rect(0, 0, pageWidth, 45, "F");
  doc.setTextColor(255, 107, 0);
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("NNH AI Studio", 20, y + 5);
  doc.setTextColor(200, 200, 200);
  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.text(copy.pdf.title, 20, y + 15);

  // Date and progress
  y = 55;
  const totalChecked = checkedItems.size;
  const percentage = Math.round((totalChecked / TOTAL_ITEMS) * 100);
  doc.setTextColor(60, 60, 60);
  doc.setFontSize(10);
  doc.text(
    `${copy.pdf.dateLabel}: ${formatLocaleDate(new Date(), locale)}`,
    20,
    y,
  );
  doc.text(
    `${copy.pdf.progressLabel}: ${totalChecked}/${TOTAL_ITEMS} (${percentage}%)`,
    20,
    y + 6,
  );

  // Overall score box
  y = 75;
  doc.setFillColor(245, 245, 245);
  doc.roundedRect(20, y - 5, pageWidth - 40, 20, 3, 3, "F");
  doc.setTextColor(30, 30, 30);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(`${copy.pdf.overallProgressLabel}: ${percentage}%`, 30, y + 7);

  // Sections
  y = 100;
  for (const category of getCategories(contentLocale)) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }

    const catChecked = category.items.filter((item) =>
      checkedItems.has(item.id),
    ).length;
    const catPct = Math.round((catChecked / category.items.length) * 100);

    doc.setTextColor(30, 30, 30);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text(
      `${category.title} — ${catPct}% (${catChecked}/${category.items.length})`,
      20,
      y,
    );
    y += 8;

    for (const item of category.items) {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }

      const isChecked = checkedItems.has(item.id);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");

      if (isChecked) {
        doc.setTextColor(22, 163, 74);
        const lines = doc.splitTextToSize(`✓ ${item.label}`, pageWidth - 50);
        doc.text(lines, 25, y);
        y += lines.length * 5;
      } else {
        doc.setTextColor(220, 38, 38);
        const lines = doc.splitTextToSize(`✗ ${item.label}`, pageWidth - 50);
        doc.text(lines, 25, y);
        y += lines.length * 5;
      }
      y += 2;
    }
    y += 6;
  }

  // Footer CTA
  if (y > 240) {
    doc.addPage();
    y = 20;
  }
  y += 10;
  doc.setDrawColor(255, 107, 0);
  doc.setLineWidth(0.5);
  doc.line(20, y, pageWidth - 20, y);
  y += 10;
  doc.setTextColor(255, 107, 0);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(copy.pdf.automateTitle, 20, y);
  y += 7;
  doc.setTextColor(100, 100, 100);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(copy.pdf.automateDescription, 20, y);
  y += 6;
  doc.setTextColor(59, 130, 246);
  doc.textWithLink(copy.pdf.visitLink, 20, y, { url: "https://nnh.ae" });

  doc.save(copy.pdf.fileName);
}

// ═══════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════

export function SeoChecklistClient(): React.ReactElement {
  const locale = useLocale();
  const contentLocale = locale === "ar" ? "ar" : "en";
  const copy = getSeoChecklistUiCopy(contentLocale);
  const categories = useMemo(() => getCategories(contentLocale), [contentLocale]);
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(
    new Set(),
  );
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null && saved !== "") {
        const parsed = JSON.parse(saved) as string[];
        setCheckedItems(new Set(parsed));
      }
    } catch {
      // Ignore parse errors
    }
    setIsHydrated(true);
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...checkedItems]));
  }, [checkedItems, isHydrated]);

  const overallProgress = useMemo(
    () => Math.round((checkedItems.size / TOTAL_ITEMS) * 100),
    [checkedItems],
  );

  const toggleItem = useCallback((id: string) => {
    setCheckedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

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
  }, []);

  const handleExportPdf = useCallback(() => {
    // jsPDF's built-in fonts cannot shape Arabic; the browser's print-to-PDF can.
    if (contentLocale === "ar") {
      window.print();
      return;
    }
    void generateChecklistPdf(checkedItems, locale);
  }, [checkedItems, locale, contentLocale]);

  const progressColor = useMemo(() => {
    if (overallProgress >= 66) return "bg-emerald-500";
    if (overallProgress >= 33) return "bg-yellow-500";
    return "bg-red-500";
  }, [overallProgress]);

  const progressTextColor = useMemo(() => {
    if (overallProgress >= 66) return "text-emerald-400";
    if (overallProgress >= 33) return "text-yellow-400";
    return "text-red-400";
  }, [overallProgress]);

  return (
    <section className="pt-32 pb-20 px-6">
      <motion.div
        className="max-w-3xl mx-auto"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Hero */}
        <div className="text-center mb-12">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            {formatSeoChecklistTemplate(copy.heroBadge, { count: TOTAL_ITEMS })}
          </span>
          <h1 className="text-4xl md:text-5xl font-bold text-ui-12 mb-4 tracking-tight">
            {copy.heroTitle}
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-brand-600">
              {copy.heroHighlight}
            </span>
          </h1>
          <p className="text-lg text-ui-7 max-w-lg mx-auto leading-relaxed">
            {formatSeoChecklistTemplate(copy.heroDescription, {
              count: TOTAL_ITEMS,
            })}
          </p>
        </div>

        {/* Overall Progress */}
        <Card size="compact" className="mb-8 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-ui-12">
              {copy.overallProgress}
            </span>
            <span className={`text-sm font-bold ${progressTextColor}`}>
              {checkedItems.size} / {TOTAL_ITEMS} ({overallProgress}%)
            </span>
          </div>
          <div className="w-full h-3 bg-ui-3 rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${progressColor}`}
              initial={{ width: 0 }}
              animate={{ width: `${overallProgress}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </div>
          <div className="flex items-center justify-between mt-3">
            <div className="flex gap-2">
              <Button
                onClick={handleExportPdf}
                variant="outline"
                size="sm"
                className="border-ui-4 text-ui-8 hover:border-brand-500/40 text-xs h-8"
              >
                <Download className="w-3.5 h-3.5 mr-1.5" />
                {copy.exportPdf}
              </Button>
              <Button
                onClick={() => {
                  setShowResetConfirm(true);
                }}
                variant="ghost"
                size="sm"
                className="text-ui-6 hover:text-red-400 text-xs h-8"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                {copy.reset}
              </Button>
            </div>
          </div>
        </Card>

        {/* Categories */}
        <div className="space-y-4">
          {categories.map((category) => {
            const Icon = category.icon;
            const catChecked = category.items.filter((item) =>
              checkedItems.has(item.id),
            ).length;
            const catPct = Math.round(
              (catChecked / category.items.length) * 100,
            );
            const isCollapsed = collapsedCategories.has(category.id);
            const catColor =
              catPct >= 66
                ? "text-emerald-400"
                : catPct >= 33
                  ? "text-yellow-400"
                  : catPct > 0
                    ? "text-red-400"
                    : "text-ui-5";

            return (
              <Card
                key={category.id}
                size="compact"
                className="overflow-hidden"
              >
                {/* Category Header */}
                <Button
                  onClick={() => toggleCategory(category.id)}
                  variant="row"
                  size="auto"
                  className="flex items-center px-5 py-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-ui-3/80 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-ui-7" />
                    </div>
                    <div className="text-left">
                      <span className="font-medium text-ui-12 block">
                        {category.title}
                      </span>
                      <span className="text-xs text-ui-6">
                        {formatSeoChecklistTemplate(copy.completed, {
                          done: catChecked,
                          total: category.items.length,
                        })}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-medium ${catColor}`}>
                      {catPct}%
                    </span>
                    {isCollapsed ? (
                      <ChevronDown className="w-4 h-4 text-ui-6" />
                    ) : (
                      <ChevronUp className="w-4 h-4 text-ui-6" />
                    )}
                  </div>
                </Button>

                {/* Category Progress Bar */}
                <div className="px-5 pb-1">
                  <div className="w-full h-1 bg-ui-3 rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${
                        catPct >= 66
                          ? "bg-emerald-500"
                          : catPct >= 33
                            ? "bg-yellow-500"
                            : "bg-red-500"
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
                      <div className="divide-y divide-ui-3/30">
                        {category.items.map((item) => {
                          const isChecked = checkedItems.has(item.id);
                          const isExpanded = expandedItems.has(item.id);

                          return (
                            <div key={item.id}>
                              <div className="flex items-start gap-3 px-5 py-3.5">
                                <Button
                                  onClick={() => {
                                    toggleItem(item.id);
                                  }}
                                  variant="ghost"
                                  size="icon-xs"
                                  className="flex-shrink-0 mt-0.5"
                                >
                                  <motion.div whileTap={{ scale: 0.85 }}>
                                    {isChecked ? (
                                      <CheckCircle2 className="size-5 text-emerald-400" />
                                    ) : (
                                      <Circle className="size-5 text-ui-5" />
                                    )}
                                  </motion.div>
                                </Button>
                                <div className="flex-1 min-w-0">
                                  <Button
                                    onClick={() => toggleItem(item.id)}
                                    variant="ghost"
                                    size="auto"
                                    className="text-left whitespace-normal"
                                  >
                                    <span
                                      className={`text-sm leading-relaxed ${
                                        isChecked
                                          ? "text-ui-8 line-through decoration-ui-5"
                                          : "text-ui-7"
                                      }`}
                                    >
                                      {item.label}
                                    </span>
                                  </Button>
                                </div>
                                <Button
                                  onClick={() => {
                                    toggleHowTo(item.id);
                                  }}
                                  variant="ghost"
                                  size="icon-xs"
                                  className="flex-shrink-0"
                                  title={copy.howTo}
                                >
                                  <Info className="w-4 h-4" />
                                </Button>
                              </div>
                              <AnimatePresence>
                                {isExpanded && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="overflow-hidden"
                                  >
                                    <div className="mx-5 mb-3 p-3 bg-ui-3/30 rounded-lg">
                                      <p className="text-xs text-ui-7 leading-relaxed">
                                        <span className="text-brand-400 font-medium">
                                          {copy.howToPrefix}
                                        </span>{" "}
                                        {item.howTo}
                                      </p>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            );
          })}
        </div>

        {/* CTA Section */}
        <Card
          size="compact"
          className="mt-12 bg-gradient-to-br from-brand-500/5 to-transparent p-8 md:p-10 text-center"
        >
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 rounded-xl bg-brand-500/10 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-brand-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-ui-12 mb-3">
            {copy.ctaTitle}
          </h3>
          <p className="text-ui-7 max-w-lg mx-auto mb-6 leading-relaxed">
            {copy.ctaDescription}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/signup">
              <Button
                size="lg"
                className="h-12 px-8 bg-brand-500 hover:bg-brand-600 text-ui-12 font-semibold"
              >
                {copy.ctaPrimary}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link href="/features">
              <Button
                size="lg"
                variant="ghost"
                className="h-12 px-8 text-ui-7 hover:text-ui-12"
              >
                {copy.ctaSecondary}
              </Button>
            </Link>
          </div>
        </Card>

        {/* Reset Confirmation Modal */}
        <AnimatePresence>
          {showResetConfirm && (
            <motion.div
              className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="w-full max-w-sm"
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
              >
                <Card size="compact" className="p-6">
                  <h4 className="text-lg font-semibold text-ui-12 mb-2">
                    {copy.resetTitle}
                  </h4>
                  <p className="text-sm text-ui-7 mb-4">
                    {copy.resetDescription}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      onClick={handleReset}
                      className="flex-1 bg-red-500 hover:bg-red-600 text-ui-12"
                    >
                      {copy.resetAll}
                    </Button>
                    <Button
                      onClick={() => {
                        setShowResetConfirm(false);
                      }}
                      variant="ghost"
                      className="flex-1 text-ui-7 hover:text-ui-12"
                    >
                      {copy.cancel}
                    </Button>
                  </div>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
