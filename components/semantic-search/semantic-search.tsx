"use client";

import React, { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, FileText, Database, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { getEmbeddingStatsAction } from "@/app/actions/embeddings";
import { logError } from "@/lib/logger";

interface SemanticSearchResult {
  id: string;
  text: string;
  similarityScore: number;
  rating?: number;
  reviewerName?: string;
  reviewDate?: string;
  question?: string;
  answer?: string;
  category?: string;
  usageCount?: number;
}

interface EmbeddingStats {
  reviews?: {
    total: number;
    withEmbeddings: number;
    withoutEmbeddings: number;
  };
  knowledgeBase?: {
    total: number;
    withEmbeddings: number;
    withoutEmbeddings: number;
  };
  cache?: {
    total: number;
    expired: number;
    active: number;
  };
}

interface SemanticSearchProps {
  locationId: string;
}

export function SemanticSearch({
  locationId,
}: SemanticSearchProps): React.JSX.Element {
  const t = useTranslations("semanticSearch");
  const tBilling = useTranslations("billing");
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SemanticSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchType, setSearchType] = useState<"reviews" | "knowledge-base">(
    "reviews",
  );
  const [threshold, setThreshold] = useState([0.7]);
  const [limit, setLimit] = useState([10]);
  const [useCache, setUseCache] = useState(true);
  const [fromCache, setFromCache] = useState(false);
  const [stats, setStats] = useState<EmbeddingStats | null>(null);
  const [isGeneratingEmbeddings, setIsGeneratingEmbeddings] = useState(false);

  const performSearch = useCallback(async () => {
    if (!query.trim()) return;

    setIsLoading(true);
    setFromCache(false);

    try {
      const params = new URLSearchParams({
        query,
        locationId,
        type: searchType,
        limit: limit[0].toString(),
        threshold: threshold[0].toString(),
        useCache: useCache.toString(),
      });

      const response = await fetch(`/api/semantic-search?${params}`);
      const data = await response.json();

      if (!response.ok) {
        if (
          response.status === 403 &&
          (data.code === "AI_NOT_AVAILABLE" ||
            typeof data.upgradeUrl === "string")
        ) {
          toast.error(tBilling("upgrade_required") ?? "Upgrade Required", {
            description:
              tBilling("ai_requires_upgrade") ??
              "AI features require a Starter plan or higher.",
            action: {
              label: tBilling("upgrade") ?? "Upgrade",
              onClick: () =>
                router.push(
                  typeof data.upgradeUrl === "string"
                    ? data.upgradeUrl
                    : "/pricing",
                ),
            },
          });
          return;
        }
        throw new Error(data.error ?? "Search failed");
      }

      setResults(data.data);
      setFromCache(data.fromCache);
    } catch (error) {
      logError("Search error:", error);
      toast.error(error instanceof Error ? error.message : "Search failed");
    } finally {
      setIsLoading(false);
    }
  }, [
    query,
    locationId,
    searchType,
    threshold,
    limit,
    useCache,
    tBilling,
    router,
  ]);

  const fetchStats = useCallback(async () => {
    try {
      const result = await getEmbeddingStatsAction({ locationId });

      if (!result.success) {
        throw new Error(result.error ?? "Failed to fetch stats");
      }

      if (result.data) {
        setStats(result.data);
      }
    } catch (error) {
      logError("Stats error:", error);
    }
  }, [locationId]);

  const generateEmbeddings = useCallback(
    async (type: "reviews" | "knowledge-base") => {
      setIsGeneratingEmbeddings(true);

      try {
        const response = await fetch("/api/semantic-search", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            locationId,
            type,
            batchSize: 5,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          if (
            response.status === 403 &&
            (data.code === "AI_NOT_AVAILABLE" ||
              typeof data.upgradeUrl === "string")
          ) {
            toast.error(tBilling("upgrade_required") ?? "Upgrade Required", {
              description:
                tBilling("ai_requires_upgrade") ??
                "AI features require a Starter plan or higher.",
              action: {
                label: tBilling("upgrade") ?? "Upgrade",
                onClick: () =>
                  router.push(
                    typeof data.upgradeUrl === "string"
                      ? data.upgradeUrl
                      : "/pricing",
                  ),
              },
            });
            return;
          }
          throw new Error(data.error ?? "Failed to generate embeddings");
        }

        toast.success(data.message);
        // Refresh stats after generating embeddings
        await fetchStats();
      } catch (error) {
        logError("Embedding generation error:", error);
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to generate embeddings",
        );
      } finally {
        setIsGeneratingEmbeddings(false);
      }
    },
    [locationId, fetchStats, tBilling, router],
  );

  // Fetch stats on mount
  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  const renderStars = (rating: number): React.JSX.Element[] => {
    return Array.from({ length: 5 }, (_, i) => (
      <span
        key={i}
        className={i < rating ? "text-yellow-400" : "text-gray-300"}
      >
        ★
      </span>
    ));
  };

  const renderResult = (result: SemanticSearchResult): React.JSX.Element => {
    if (searchType === "reviews") {
      return (
        <Card key={result.id} className="mb-4">
          <CardContent className="pt-6">
            <div className="flex justify-between items-start mb-2">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-medium">{result.reviewerName}</span>
                  {result.rating !== undefined &&
                    result.rating !== null &&
                    renderStars(result.rating)}
                  <Badge variant="secondary">
                    {t("percent_match", {
                      score: (result.similarityScore * 100).toFixed(1),
                    })}
                  </Badge>
                </div>
                <p className="text-sm text-gray-600 mb-2">{result.text}</p>
                {result.reviewDate !== undefined &&
                  result.reviewDate !== "" && (
                    <p className="text-xs text-gray-500">
                      {new Date(result.reviewDate).toLocaleDateString()}
                    </p>
                  )}
              </div>
            </div>
          </CardContent>
        </Card>
      );
    } else {
      return (
        <Card key={result.id} className="mb-4">
          <CardContent className="pt-6">
            <div className="flex justify-between items-start mb-2">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline">{result.category}</Badge>
                  <Badge variant="secondary">
                    {t("percent_match", {
                      score: (result.similarityScore * 100).toFixed(1),
                    })}
                  </Badge>
                  {result.usageCount !== undefined &&
                    result.usageCount !== null &&
                    result.usageCount > 0 && (
                      <Badge variant="outline">
                        {t("used_times", { count: result.usageCount })}
                      </Badge>
                    )}
                </div>
                <h4 className="font-medium mb-2">{result.question}</h4>
                <p className="text-sm text-gray-600">{result.answer}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">{t("title")}</h2>
          <p className="text-gray-600">{t("description")}</p>
        </div>
        {fromCache && (
          <Badge variant="secondary" className="flex items-center gap-1">
            <Database className="w-3 h-3" />
            {t("from_cache")}
          </Badge>
        )}
      </div>

      {/* Embedding Stats */}
      {stats && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              {t("embedding_stats")}
            </CardTitle>
            <CardDescription>{t("embedding_stats_desc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  {t("reviews")}
                </h4>
                <div className="space-y-1 text-sm">
                  <p>
                    {t("total")}: {stats.reviews?.total ?? 0}
                  </p>
                  <p className="text-green-600">
                    {t("with_embeddings")}: {stats.reviews?.withEmbeddings ?? 0}
                  </p>
                  <p className="text-orange-600">
                    {t("without_embeddings")}:{" "}
                    {stats.reviews?.withoutEmbeddings ?? 0}
                  </p>
                </div>
                {(stats.reviews?.withoutEmbeddings ?? 0) > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2"
                    onClick={() => void generateEmbeddings("reviews")}
                    disabled={isGeneratingEmbeddings}
                  >
                    {isGeneratingEmbeddings ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      t("generate")
                    )}
                  </Button>
                )}
              </div>

              <div>
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <Database className="w-4 h-4" />
                  {t("knowledge")}
                </h4>
                <div className="space-y-1 text-sm">
                  <p>
                    {t("total")}: {stats.knowledgeBase?.total ?? 0}
                  </p>
                  <p className="text-green-600">
                    {t("with_embeddings")}:{" "}
                    {stats.knowledgeBase?.withEmbeddings ?? 0}
                  </p>
                  <p className="text-orange-600">
                    {t("without_embeddings")}:{" "}
                    {stats.knowledgeBase?.withoutEmbeddings ?? 0}
                  </p>
                </div>
                {(stats.knowledgeBase?.withoutEmbeddings ?? 0) > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2"
                    onClick={() => void generateEmbeddings("knowledge-base")}
                    disabled={isGeneratingEmbeddings}
                  >
                    {isGeneratingEmbeddings ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      t("generate")
                    )}
                  </Button>
                )}
              </div>

              <div>
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <Database className="w-4 h-4" />
                  {t("cache")}
                </h4>
                <div className="space-y-1 text-sm">
                  <p>
                    {t("total")}: {stats.cache?.total ?? 0}
                  </p>
                  <p className="text-green-600">
                    {t("active")}: {stats.cache?.active ?? 0}
                  </p>
                  <p className="text-red-600">
                    {t("expired")}: {stats.cache?.expired ?? 0}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search Controls */}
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
                  setQuery(e.target.value);
                }}
                onKeyPress={(e) => {
                  if (e.key === "Enter") void performSearch();
                }}
                className="w-full"
              />
            </div>
            <Button
              onClick={() => void performSearch()}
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
                onValueChange={(value) =>
                  setSearchType(value as "reviews" | "knowledge-base")
                }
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
                onValueChange={setThreshold}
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
                onValueChange={setLimit}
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
                onCheckedChange={setUseCache}
              />
              <Label htmlFor="use-cache" className="text-sm font-medium">
                {t("use_cache")}
              </Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search Results */}
      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5" />
              {t("search_results", { count: results.length })}
            </CardTitle>
            <CardDescription>
              {searchType === "reviews"
                ? t("customer_reviews_matching")
                : t("knowledge_entries_matching")}
            </CardDescription>
          </CardHeader>
          <CardContent>{results.map(renderResult)}</CardContent>
        </Card>
      )}

      {results.length === 0 && query && !isLoading && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {t("no_results")}
              </h3>
              <p className="text-gray-600">{t("try_adjusting")}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
