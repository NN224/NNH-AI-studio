"use client";

import type React from "react";
import { Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useTranslations } from "next-intl";
import type { SearchType } from "./semantic-search-types";

interface SearchControlsCardProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSearch: () => void;
  isLoading: boolean;
  searchType: SearchType;
  onSearchTypeChange: (value: SearchType) => void;
  threshold: number[];
  onThresholdChange: (value: number[]) => void;
  limit: number[];
  onLimitChange: (value: number[]) => void;
  useCache: boolean;
  onUseCacheChange: (value: boolean) => void;
}

export function SearchControlsCard({
  query,
  onQueryChange,
  onSearch,
  isLoading,
  searchType,
  onSearchTypeChange,
  threshold,
  onThresholdChange,
  limit,
  onLimitChange,
  useCache,
  onUseCacheChange,
}: SearchControlsCardProps): React.JSX.Element {
  const t = useTranslations("semanticSearch");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("search_configuration")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-4">
          <div className="flex-1">
            <Input
              placeholder={t("placeholder_query")}
              value={query}
              onChange={(e) => {
                onQueryChange(e.target.value);
              }}
              onKeyPress={(e) => {
                if (e.key === "Enter") void onSearch();
              }}
              className="w-full"
            />
          </div>
          <Button
            onClick={() => void onSearch()}
            disabled={!query.trim() || isLoading}
            className="flex items-center gap-2"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            {t("search")}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <Label className="text-sm font-medium">{t("search_type")}</Label>
            <Tabs
              value={searchType}
              onValueChange={(value) => onSearchTypeChange(value as SearchType)}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="reviews">{t("reviews")}</TabsTrigger>
                <TabsTrigger value="knowledge-base">
                  {t("knowledge")}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div>
            <Label className="text-sm font-medium">
              {t("similarity_threshold")}: {threshold[0].toFixed(2)}
            </Label>
            <Slider
              value={threshold}
              onValueChange={onThresholdChange}
              max={1}
              min={0.1}
              step={0.05}
              className="mt-2"
            />
          </div>

          <div>
            <Label className="text-sm font-medium">
              {t("results_limit")}: {limit[0]}
            </Label>
            <Slider
              value={limit}
              onValueChange={onLimitChange}
              max={50}
              min={1}
              step={1}
              className="mt-2"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="use-cache"
              checked={useCache}
              onCheckedChange={onUseCacheChange}
            />
            <Label htmlFor="use-cache" className="text-sm font-medium">
              {t("use_cache")}
            </Label>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
