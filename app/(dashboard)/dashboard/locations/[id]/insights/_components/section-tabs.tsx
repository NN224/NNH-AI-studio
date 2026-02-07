"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/section-tabs.tsx
// Tab navigation for switching between Performance, Rank Tracking, and Competitors sections

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { BarChart3, Trophy, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// ============================================================================
// Types
// ============================================================================

export type InsightsSection = "performance" | "rankings" | "competitors";

interface SectionTabsProps {
  activeSection: InsightsSection;
  onSectionChange: (section: InsightsSection) => void;
  keywordsCount?: number;
  /** Optional: called when user hovers/focuses a tab (for prefetching section data) */
  onSectionHover?: (section: InsightsSection) => void;
}

// ============================================================================
// Component
// ============================================================================

export function SectionTabs({
  activeSection,
  onSectionChange,
  keywordsCount = 0,
  onSectionHover,
}: SectionTabsProps): React.JSX.Element {
  const t = useTranslations("insights");
  const tabsRef = useRef<HTMLDivElement>(null);

  const tabs = [
    {
      id: "performance" as const,
      label: t("performance"),
      icon: BarChart3,
      badge: null,
      disabled: false,
    },
    {
      id: "rankings" as const,
      label: t("rank_tracking"),
      icon: Trophy,
      badge: keywordsCount > 0 ? keywordsCount : null,
      disabled: false,
    },
    {
      id: "competitors" as const,
      label: t("competitors"),
      icon: TrendingUp,
      badge: null,
      disabled: false,
    },
  ];

  // Handle keyboard navigation for tabs (WCAG 2.1 compliance)
  const handleKeyDown = (
    e: React.KeyboardEvent,
    currentIndex: number,
  ): void => {
    let newIndex = currentIndex;

    switch (e.key) {
      case "ArrowLeft":
        e.preventDefault();
        newIndex = currentIndex > 0 ? currentIndex - 1 : tabs.length - 1;
        break;
      case "ArrowRight":
        e.preventDefault();
        newIndex = currentIndex < tabs.length - 1 ? currentIndex + 1 : 0;
        break;
      case "Home":
        e.preventDefault();
        newIndex = 0;
        break;
      case "End":
        e.preventDefault();
        newIndex = tabs.length - 1;
        break;
      default:
        return;
    }

    // Skip disabled tabs
    const maxIterations = tabs.length;
    let iterations = 0;
    while (tabs[newIndex].disabled && iterations < maxIterations) {
      if (e.key === "ArrowLeft" || e.key === "End") {
        newIndex = newIndex > 0 ? newIndex - 1 : tabs.length - 1;
      } else {
        newIndex = newIndex < tabs.length - 1 ? newIndex + 1 : 0;
      }
      iterations++;
    }

    // Don't change if all tabs are disabled (safety check)
    if (tabs[newIndex].disabled) return;

    onSectionChange(tabs[newIndex].id);

    // Focus the new tab
    const buttons = tabsRef.current?.querySelectorAll("button");
    if (buttons?.[newIndex]) {
      (buttons[newIndex] as HTMLButtonElement).focus();
    }
  };

  return (
    <TooltipProvider>
      <div
        ref={tabsRef}
        role="tablist"
        aria-label={t("insights_sections")}
        className="flex w-full items-center gap-2 p-1 bg-zinc-900/50 rounded-xl overflow-x-auto scrollbar-hide"
      >
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${tab.id}-tab`}
            aria-selected={activeSection === tab.id}
            aria-controls={`${tab.id}-panel`}
            aria-disabled={tab.disabled}
            tabIndex={activeSection === tab.id ? 0 : -1}
            onKeyDown={(e) => handleKeyDown(e, index)}
            onClick={() => !tab.disabled && onSectionChange(tab.id)}
            onMouseEnter={() => !tab.disabled && onSectionHover?.(tab.id)}
            onFocus={() => !tab.disabled && onSectionHover?.(tab.id)}
            disabled={tab.disabled}
            className={cn(
              "flex items-center gap-2 px-4 sm:px-6 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0",
              activeSection === tab.id
                ? "bg-zinc-800 text-white shadow-lg"
                : "text-zinc-500 hover:text-white",
              tab.disabled && "opacity-50 cursor-not-allowed",
            )}
          >
            <tab.icon className="h-4 w-4" aria-hidden="true" />
            {tab.label}
            {tab.badge !== null && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex">
                    <Badge
                      variant="secondary"
                      className={cn(
                        "ml-1",
                        typeof tab.badge === "string" && "text-xs",
                      )}
                      aria-label={
                        typeof tab.badge === "number"
                          ? t("keywords_tracked", { count: tab.badge })
                          : t("badge_status", { label: tab.badge })
                      }
                    >
                      {tab.badge}
                    </Badge>
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top">
                  <p className="text-xs">
                    {typeof tab.badge === "number"
                      ? t("keywords_tracked", { count: tab.badge })
                      : t("badge_status", { label: tab.badge })}
                  </p>
                </TooltipContent>
              </Tooltip>
            )}
          </button>
        ))}
      </div>
    </TooltipProvider>
  );
}
