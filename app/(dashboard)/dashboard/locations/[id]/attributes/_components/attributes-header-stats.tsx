"use client";

import { Tags, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionHeader } from "@/components/locations/shared";
import { Input } from "@/components/ui/input";
import { useAttrTranslations } from "./use-attr-translations";

interface AttributesHeaderStatsProps {
  stats: {
    total: number;
    set: number;
    missing: number;
  };
  searchQuery: string;
  onSearchChange: (query: string) => void;
  activeFilter: "all" | "set" | "missing";
  onFilterChange: (filter: "all" | "set" | "missing") => void;
}

export function AttributesHeaderStats({
  stats,
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
}: AttributesHeaderStatsProps): React.JSX.Element {
  const t = useAttrTranslations();

  return (
    <div className="space-y-6">
      {/* Title & Description */}
      <SectionHeader
        icon={Tags}
        title={t("business_attributes")}
        description={t("business_attributes_desc")}
      />

      {/* Stats Cards (grid-cols-1 sm:grid-cols-3) */}
      {stats.total > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border border-border bg-zinc-900/50">
            <p className="text-2xl font-bold text-white">{stats.total}</p>
            <p className="text-xs text-zinc-500">{t("total_attributes")}</p>
          </div>
          <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
            <p className="text-2xl font-bold text-emerald-400">{stats.set}</p>
            <p className="text-xs text-zinc-500">{t("configured")}</p>
          </div>
          <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5">
            <p className="text-2xl font-bold text-amber-400">{stats.missing}</p>
            <p className="text-xs text-zinc-500">{t("missing")}</p>
          </div>
        </div>
      )}

      {/* Search & Filter Controls */}
      {stats.total > 0 && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Search */}
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input
              type="search"
              placeholder={t("search_attributes")}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="ps-10 bg-zinc-900/50 border-white/10"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-1 p-1 bg-zinc-900/50 border border-border rounded-lg overflow-x-auto">
            {[
              { key: "all", label: t("all"), count: stats.total },
              { key: "set", label: t("set"), count: stats.set },
              { key: "missing", label: t("missing"), count: stats.missing },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => onFilterChange(tab.key as "all" | "set" | "missing")}
                className={cn(
                  "px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap",
                  activeFilter === tab.key
                    ? "bg-white text-black"
                    : "text-zinc-400 hover:text-white",
                )}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
