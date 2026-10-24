"use client";

import { Search } from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useAttrTranslations } from "./use-attr-translations";

type AttributesFilter = "all" | "set" | "missing";

interface AttributesHeaderStatsProps {
  stats: {
    total: number;
    set: number;
    missing: number;
  };
  searchQuery: string;
  onSearchChange: (query: string) => void;
  activeFilter: AttributesFilter;
  onFilterChange: (filter: AttributesFilter) => void;
}

export function AttributesHeaderStats({
  stats,
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
}: AttributesHeaderStatsProps): React.JSX.Element {
  const t = useAttrTranslations();

  const statCards = [
    {
      label: t("total_attributes"),
      value: stats.total,
      tone: "text-foreground",
    },
    { label: t("configured"), value: stats.set, tone: "text-success" },
    { label: t("missing"), value: stats.missing, tone: "text-warning" },
  ];

  const filters: { key: AttributesFilter; label: string; count: number }[] = [
    { key: "all", label: t("all"), count: stats.total },
    { key: "set", label: t("set"), count: stats.set },
    { key: "missing", label: t("missing"), count: stats.missing },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t("business_attributes")}
        description={t("business_attributes_desc")}
      />

      {stats.total > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {statCards.map((stat) => (
            <Card key={stat.label} size="compact">
              <p className={`text-2xl font-bold tabular-nums ${stat.tone}`}>
                {stat.value}
              </p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </Card>
          ))}
        </div>
      )}

      {stats.total > 0 && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label={t("search_attributes")}
              placeholder={t("search_attributes")}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="ps-10"
            />
          </div>

          <div className="flex gap-1 overflow-x-auto">
            {filters.map((tab) => (
              <Button
                key={tab.key}
                type="button"
                variant="outline"
                size="xs"
                onClick={() => onFilterChange(tab.key)}
                aria-pressed={activeFilter === tab.key}
                className="whitespace-nowrap tabular-nums"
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
