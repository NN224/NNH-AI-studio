"use client";

import { Tags, Search } from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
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
          <Card size="compact">
            <p className="text-2xl font-bold text-ui-12">{stats.total}</p>
            <p className="text-xs text-ui-6">{t("total_attributes")}</p>
          </Card>
          <Card
            size="compact"
            className="border-success-border/20 bg-success-bg/5"
          >
            <p className="text-2xl font-bold text-success">{stats.set}</p>
            <p className="text-xs text-ui-6">{t("configured")}</p>
          </Card>
          <Card
            size="compact"
            className="border-warning-border/20 bg-warning-bg/5"
          >
            <p className="text-2xl font-bold text-warning">{stats.missing}</p>
            <p className="text-xs text-ui-6">{t("missing")}</p>
          </Card>
        </div>
      )}

      {/* Search & Filter Controls */}
      {stats.total > 0 && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Search */}
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ui-6" />
            <Input
              type="search"
              placeholder={t("search_attributes")}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="ps-10"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-1 p-1 bg-ui-2/50 border border-border rounded-lg overflow-x-auto">
            {[
              { key: "all", label: t("all"), count: stats.total },
              { key: "set", label: t("set"), count: stats.set },
              { key: "missing", label: t("missing"), count: stats.missing },
            ].map((tab) => (
              <Button
                key={tab.key}
                type="button"
                variant="outline"
                size="xs"
                onClick={() =>
                  onFilterChange(tab.key as "all" | "set" | "missing")
                }
                aria-pressed={activeFilter === tab.key}
                className="whitespace-nowrap"
              >
                {tab.label} ({tab.count})
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
