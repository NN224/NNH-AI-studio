"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Database,
  FileText,
  Brain,
  Loader2,
  RefreshCw,
  Trash2,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  getEmbeddingStatsAction,
  generateReviewEmbeddingsAction,
  generateKnowledgeBaseEmbeddingsAction,
  cleanupSearchCacheAction,
} from "@/app/actions/embeddings";
import { logError } from "@/lib/logger";
import { useTranslations } from "next-intl";

interface EmbeddingStats {
  reviews: {
    total: number;
    withEmbeddings: number;
    withoutEmbeddings: number;
  };
  knowledgeBase: {
    total: number;
    withEmbeddings: number;
    withoutEmbeddings: number;
  };
  cache: {
    total: number;
    expired: number;
    active: number;
  };
}

const defaultStats: EmbeddingStats = {
  reviews: { total: 0, withEmbeddings: 0, withoutEmbeddings: 0 },
  knowledgeBase: { total: 0, withEmbeddings: 0, withoutEmbeddings: 0 },
  cache: { total: 0, expired: 0, active: 0 },
};

interface EmbeddingManagementProps {
  locationId: string;
}

export function EmbeddingManagement({
  locationId,
}: EmbeddingManagementProps): React.JSX.Element {
  const t = useTranslations("billing");
  const router = useRouter();
  const [stats, setStats] = useState<EmbeddingStats>(defaultStats);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState<
    "reviews" | "knowledge-base" | null
  >(null);
  const [isCleaning, setIsCleaning] = useState(false);

  const fetchStats = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      const result = await getEmbeddingStatsAction({ locationId });
      if (result.success === true && result.data !== undefined) {
        // Safely extract stats with defaults
        const data = result.data as {
          reviews?: {
            total?: number;
            withEmbeddings?: number;
            withoutEmbeddings?: number;
          };
          knowledgeBase?: {
            total?: number;
            withEmbeddings?: number;
            withoutEmbeddings?: number;
          };
          cache?: { total?: number; expired?: number; active?: number };
        };

        setStats({
          reviews: {
            total: data.reviews?.total ?? 0,
            withEmbeddings: data.reviews?.withEmbeddings ?? 0,
            withoutEmbeddings: data.reviews?.withoutEmbeddings ?? 0,
          },
          knowledgeBase: {
            total: data.knowledgeBase?.total ?? 0,
            withEmbeddings: data.knowledgeBase?.withEmbeddings ?? 0,
            withoutEmbeddings: data.knowledgeBase?.withoutEmbeddings ?? 0,
          },
          cache: {
            total: data.cache?.total ?? 0,
            expired: data.cache?.expired ?? 0,
            active: data.cache?.active ?? 0,
          },
        });
      } else {
        toast.error("Failed to fetch embedding statistics");
        setStats(defaultStats);
      }
    } catch (error) {
      logError("Error fetching stats:", error);
      toast.error("Failed to fetch embedding statistics");
      setStats(defaultStats);
    } finally {
      setIsLoading(false);
    }
  }, [locationId]);

  const generateEmbeddings = async (
    type: "reviews" | "knowledge-base",
  ): Promise<void> => {
    setIsGenerating(type);
    try {
      const action =
        type === "reviews"
          ? generateReviewEmbeddingsAction
          : generateKnowledgeBaseEmbeddingsAction;

      const result = await action({
        locationId,
        batchSize: 10,
      });

      if (result.success === true && result.data !== undefined) {
        const data = result.data as { message?: string; processed?: number };
        toast.success(
          (data.message ?? "") !== ""
            ? (data.message ?? "")
            : "Embeddings generated successfully",
        );
        await fetchStats(); // Refresh stats
      } else {
        if (result.code === "AI_NOT_AVAILABLE") {
          toast.error(t("upgrade_required") ?? "Upgrade Required", {
            description:
              t("ai_requires_upgrade") ??
              "AI features require a Starter plan or higher.",
            action: {
              label: t("upgrade") ?? "Upgrade",
              onClick: () => router.push("/pricing"),
            },
          });
        } else {
          toast.error(result.error ?? "Failed to generate embeddings");
        }
      }
    } catch (error) {
      logError("Error generating embeddings:", error);
      toast.error("Failed to generate embeddings");
    } finally {
      setIsGenerating(null);
    }
  };

  const cleanupCache = async (): Promise<void> => {
    setIsCleaning(true);
    try {
      const result = await cleanupSearchCacheAction({});
      if (result.success === true && result.data !== undefined) {
        const data = result.data as { message?: string };
        toast.success(
          (data.message ?? "") !== ""
            ? (data.message ?? "")
            : "Cache cleaned successfully",
        );
        await fetchStats(); // Refresh stats
      } else {
        toast.error(result.error ?? "Failed to cleanup cache");
      }
    } catch (error) {
      logError("Error cleaning cache:", error);
      toast.error("Failed to cleanup cache");
    } finally {
      setIsCleaning(false);
    }
  };

  useEffect(() => {
    if (locationId !== "") {
      void fetchStats();
    }
  }, [locationId, fetchStats]);

  const getProgressPercentage = (withValue: number, total: number): number => {
    return total > 0 ? Math.round((withValue / total) * 100) : 0;
  };

  const getStatusColor = (percentage: number): string => {
    if (percentage === 100) return "text-green-600";
    if (percentage >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  const getStatusIcon = (percentage: number): React.JSX.Element => {
    if (percentage === 100) return <CheckCircle className="w-4 h-4" />;
    return <AlertCircle className="w-4 h-4" />;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 animate-spin" />
            <span className="ml-2">Loading embedding statistics...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const reviewPercentage = getProgressPercentage(
    stats.reviews.withEmbeddings,
    stats.reviews.total,
  );
  const kbPercentage = getProgressPercentage(
    stats.knowledgeBase.withEmbeddings,
    stats.knowledgeBase.total,
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Embedding Management</h2>
          <p className="text-muted-foreground">
            Manage vector embeddings for semantic search capabilities
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => void fetchStats()}
          disabled={isLoading}
        >
          <RefreshCw
            className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reviews</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.reviews.total}</div>
            <p className="text-xs text-muted-foreground">Total reviews</p>
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>With embeddings:</span>
                <span className="text-green-600">
                  {stats.reviews.withEmbeddings}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Without embeddings:</span>
                <span className="text-orange-600">
                  {stats.reviews.withoutEmbeddings}
                </span>
              </div>
              <Progress value={reviewPercentage} className="mt-2" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Knowledge Base
            </CardTitle>
            <Brain className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.knowledgeBase.total}
            </div>
            <p className="text-xs text-muted-foreground">Total entries</p>
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>With embeddings:</span>
                <span className="text-green-600">
                  {stats.knowledgeBase.withEmbeddings}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Without embeddings:</span>
                <span className="text-orange-600">
                  {stats.knowledgeBase.withoutEmbeddings}
                </span>
              </div>
              <Progress value={kbPercentage} className="mt-2" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Search Cache</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.cache.total}</div>
            <p className="text-xs text-muted-foreground">Cached searches</p>
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>Active:</span>
                <span className="text-green-600">{stats.cache.active}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Expired:</span>
                <span className="text-red-600">{stats.cache.expired}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Actions</CardTitle>
          <CardDescription>
            Generate embeddings and manage cache
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="embeddings" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="embeddings">Generate Embeddings</TabsTrigger>
              <TabsTrigger value="cache">Cache Management</TabsTrigger>
            </TabsList>

            <TabsContent value="embeddings" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Reviews</CardTitle>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(reviewPercentage)}
                      <span
                        className={`text-sm ${getStatusColor(reviewPercentage)}`}
                      >
                        {reviewPercentage}% Complete
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Button
                      onClick={() => void generateEmbeddings("reviews")}
                      disabled={
                        isGenerating === "reviews" ||
                        stats.reviews.withoutEmbeddings === 0
                      }
                      className="w-full"
                    >
                      {isGenerating === "reviews" ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <FileText className="w-4 h-4 mr-2" />
                      )}
                      Generate Review Embeddings
                    </Button>
                    {stats.reviews.withoutEmbeddings === 0 &&
                      stats.reviews.total > 0 && (
                        <p className="text-sm text-green-600 mt-2">
                          All reviews have embeddings ✓
                        </p>
                      )}
                    {stats.reviews.total === 0 && (
                      <p className="text-sm text-muted-foreground mt-2">
                        No reviews found
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Knowledge Base</CardTitle>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(kbPercentage)}
                      <span
                        className={`text-sm ${getStatusColor(kbPercentage)}`}
                      >
                        {kbPercentage}% Complete
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Button
                      onClick={() => void generateEmbeddings("knowledge-base")}
                      disabled={
                        isGenerating === "knowledge-base" ||
                        stats.knowledgeBase.withoutEmbeddings === 0
                      }
                      className="w-full"
                    >
                      {isGenerating === "knowledge-base" ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Brain className="w-4 h-4 mr-2" />
                      )}
                      Generate KB Embeddings
                    </Button>
                    {stats.knowledgeBase.withoutEmbeddings === 0 &&
                      stats.knowledgeBase.total > 0 && (
                        <p className="text-sm text-green-600 mt-2">
                          All entries have embeddings ✓
                        </p>
                      )}
                    {stats.knowledgeBase.total === 0 && (
                      <p className="text-sm text-muted-foreground mt-2">
                        No knowledge base entries found
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="cache" className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Cache Cleanup</CardTitle>
                  <CardDescription>
                    Remove expired search cache entries to free up space
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Expired entries</p>
                      <p className="text-2xl font-bold text-red-600">
                        {stats.cache.expired}
                      </p>
                    </div>
                    <Button
                      variant="destructive"
                      onClick={() => void cleanupCache()}
                      disabled={isCleaning || stats.cache.expired === 0}
                    >
                      {isCleaning ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4 mr-2" />
                      )}
                      Clean Cache
                    </Button>
                  </div>
                  {stats.cache.expired === 0 && (
                    <p className="text-sm text-green-600">
                      No expired cache entries ✓
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
