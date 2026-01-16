"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/section-tabs.tsx
// Tab navigation for switching between Performance, Rank Tracking, and Competitors sections

import { useTranslations } from "next-intl";
import { BarChart3, Trophy, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// ============================================================================
// Types
// ============================================================================

export type InsightsSection = "performance" | "rankings" | "competitors";

interface SectionTabsProps {
  activeSection: InsightsSection;
  onSectionChange: (section: InsightsSection) => void;
  keywordsCount?: number;
}

// ============================================================================
// Component
// ============================================================================

export function SectionTabs({
  activeSection,
  onSectionChange,
  keywordsCount = 0,
}: SectionTabsProps) {
  const t = useTranslations("insights");

  const tabs = [
    {
      id: "performance" as const,
      label: t("performance"),
      icon: BarChart3,
      badge: null,
    },
    {
      id: "rankings" as const,
      label: t("rank_tracking"),
      icon: Trophy,
      badge: keywordsCount > 0 ? keywordsCount : null,
    },
    {
      id: "competitors" as const,
      label: t("competitors"),
      icon: TrendingUp,
      badge: t("coming_soon"),
      disabled: true,
    },
  ];

  return (
    <div className="flex items-center gap-2 p-1 bg-zinc-900/50 rounded-xl w-fit">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => !tab.disabled && onSectionChange(tab.id)}
          disabled={tab.disabled}
          className={cn(
            "flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all",
            activeSection === tab.id
              ? "bg-zinc-800 text-white shadow-lg"
              : "text-zinc-500 hover:text-white",
            tab.disabled && "opacity-50 cursor-not-allowed",
          )}
        >
          <tab.icon className="h-4 w-4" />
          {tab.label}
          {tab.badge !== null && (
            <Badge
              variant="secondary"
              className={cn("ml-1", typeof tab.badge === "string" && "text-xs")}
            >
              {tab.badge}
            </Badge>
          )}
        </button>
      ))}
    </div>
  );
}
