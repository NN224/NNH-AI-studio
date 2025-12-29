"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  CheckCircle
} from "lucide-react";
import { toast } from "sonner";
import {
  getEmbeddingStatsAction,
  generateReviewEmbeddingsAction,
  generateKnowledgeBaseEmbeddingsAction,
  cleanupSearchCacheAction
} from "@/app/actions/embeddings";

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

interface EmbeddingManagementProps {
  locationId: string;
}

export function EmbeddingManagement({ locationId }: EmbeddingManagementProps) {
  const [stats, setStats] = useState<EmbeddingStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState<"reviews" | "knowledge-base" | null>(null);
  const [isCleaning, setIsCleaning] = useState(false);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const result = await getEmbeddingStatsAction({ locationId });
      if (result.success && result.data) {
        setStats(result.data as unknown as EmbeddingStats);
      } else {
        toast.error("Failed to fetch embedding statistics");
      }
    } catch (error) {
      console.error("Error fetching stats:", error);
      toast.error("Failed to fetch embedding statistics");
    } finally {
      setIsLoading(false);
    }
  };

  const generateEmbeddings = async (type: "reviews" | "knowledge-base") => {
    setIsGenerating(type);
    try {
      const action = type === "reviews"
        ? generateReviewEmbeddingsAction
        : generateKnowledgeBaseEmbeddingsAction;

      const result = await action({
        locationId,
        batchSize: 10
      });

      if (result.success) {
        toast.success("Embeddings generated successfully");
        await fetchStats(); // Refresh stats
      } else {
        toast.error("Failed to generate embeddings");
      }
    } catch (error) {
      console.error("Error generating embeddings:", error);
      toast.error("Failed to generate embeddings");
    } finally {
      setIsGenerating(null);
    }
  };

  const cleanupCache = async () => {
    setIsCleaning(true);
    try {
      const result = await cleanupSearchCacheAction({});
      if (result.success) {
        toast.success("Cache cleaned successfully");
        await fetchStats(); // Refresh stats
      } else {
        toast.error("Failed to cleanup cache");
      }
    } catch (error) {
      console.error("Error cleaning cache:", error);
      toast.error("Failed to cleanup cache");
    } finally {
      setIsCleaning(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [locationId]);

  const getProgressPercentage = (withValue: number, total: number) => {
    return total > 0 ? Math.round((withValue / total) * 100) : 0;
  };

  const getStatusColor = (percentage: number) => {
    if (percentage === 100) return "text-green-600";
    if (percentage >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  const getStatusIcon = (percentage: number) => {
    if (percentage === 100) return <CheckCircle className="w-4 h-4" />;
    if (percentage >= 50) return <AlertCircle className="w-4 h-4" />;
    return <AlertCircle className="w-4 h-4" />;
  };

  if (isLoading || !stats) {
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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Embedding Management</h2>
          <p className="text-gray-600">
            Manage vector embeddings for semantic search capabilities
          </p>
        </div>
        <Button
          variant="outline"
          onClick={fetchStats}
          disabled={isLoading}
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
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
            <p className="text-xs text-muted-foreground">
              Total reviews
            </p>
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>With embeddings:</span>
                <span className="text-green-600">{stats.reviews.withEmbeddings}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Without embeddings:</span>
                <span className="text-orange-600">{stats.reviews.withoutEmbeddings}</span>
              </div>
              <Progress
                value={getProgressPercentage(stats.reviews.withEmbeddings, stats.reviews.total)}
                className="mt-2"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Knowledge Base</CardTitle>
            <Brain className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.knowledgeBase.total}</div>
            <p className="text-xs text-muted-foreground">
              Total entries
            </p>
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>With embeddings:</span>
                <span className="text-green-600">{stats.knowledgeBase.withEmbeddings}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Without embeddings:</span>
                <span className="text-orange-600">{stats.knowledgeBase.withoutEmbeddings}</span>
              </div>
              <Progress
                value={getProgressPercentage(stats.knowledgeBase.withEmbeddings, stats.knowledgeBase.total)}
                className="mt-2"
              />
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
            <p className="text-xs text-muted-foreground">
              Cached searches
            </p>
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
                      {getStatusIcon(getProgressPercentage(stats.reviews.withEmbeddings, stats.reviews.total))}
                      <span className={`text-sm ${getStatusColor(getProgressPercentage(stats.reviews.withEmbeddings, stats.reviews.total))}`}>
                        {getProgressPercentage(stats.reviews.withEmbeddings, stats.reviews.total)}% Complete
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Button
                      onClick={() => generateEmbeddings("reviews")}
                      disabled={isGenerating === "reviews" || stats.reviews.withoutEmbeddings === 0}
                      className="w-full"
                    >
                      {isGenerating === "reviews" ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <FileText className="w-4 h-4 mr-2" />
                      )}
                      Generate Review Embeddings
                    </Button>
                    {stats.reviews.withoutEmbeddings === 0 && (
                      <p className="text-sm text-green-600 mt-2">All reviews have embeddings</p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Knowledge Base</CardTitle>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(getProgressPercentage(stats.knowledgeBase.withEmbeddings, stats.knowledgeBase.total))}
                      <span className={`text-sm ${getStatusColor(getProgressPercentage(stats.knowledgeBase.withEmbeddings, stats.knowledgeBase.total))}`}>
                        {getProgressPercentage(stats.knowledgeBase.withEmbeddings, stats.knowledgeBase.total)}% Complete
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Button
                      onClick={() => generateEmbeddings("knowledge-base")}
                      disabled={isGenerating === "knowledge-base" || stats.knowledgeBase.withoutEmbeddings === 0}
                      className="w-full"
                    >
                      {isGenerating === "knowledge-base" ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Brain className="w-4 h-4 mr-2" />
                      )}
                      Generate KB Embeddings
                    </Button>
                    {stats.knowledgeBase.withoutEmbeddings === 0 && (
                      <p className="text-sm text-green-600 mt-2">All entries have embeddings</p>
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
                      <p className="text-2xl font-bold text-red-600">{stats.cache.expired}</p>
                    </div>
                    <Button
                      variant="destructive"
                      onClick={cleanupCache}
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
                    <p className="text-sm text-green-600">No expired cache entries</p>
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
