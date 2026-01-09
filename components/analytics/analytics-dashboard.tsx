"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  MessageSquare,
  ThumbsUp,
  Clock,
  Target,
  BookOpen,
  Lightbulb,
  AlertTriangle,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getAnalyticsAction,
  getOptimizationSuggestionsAction,
  type InteractionMetrics,
  type KnowledgeBaseMetrics,
  type PerformanceTrends,
} from "@/app/actions/analytics";

interface AnalyticsDashboardProps {
  locationId: string;
  className?: string;
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042"];

export function AnalyticsDashboard({
  locationId,
  className,
}: AnalyticsDashboardProps) {
  const t = useTranslations("analytics");
  const [period, setPeriod] = useState<"7d" | "30d" | "90d">("30d");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    metrics: InteractionMetrics;
    knowledgeBase: KnowledgeBaseMetrics;
    trends: PerformanceTrends;
  } | null>(null);
  const [suggestions, setSuggestions] = useState<{
    suggestions: Array<{
      type: string;
      priority: string;
      title: string;
      description: string;
      action: string;
      impact: string;
    }>;
    summary: {
      totalSuggestions: number;
      highPriority: number;
      mediumPriority: number;
      lowPriority: number;
    };
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Get analytics data
      const analyticsResult = await getAnalyticsAction({ locationId, period });
      if (analyticsResult.data) {
        const result = analyticsResult.data.data;
        setData({
          metrics: result,
          knowledgeBase: result.knowledgeBase,
          trends: result.trends,
        });
      }

      // Get optimization suggestions
      const suggestionsResult = await getOptimizationSuggestionsAction({
        locationId,
      });
      if (suggestionsResult.data) {
        setSuggestions(suggestionsResult.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error_load_analytics"));
    } finally {
      setLoading(false);
    }
  }, [locationId, period, t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className={cn("space-y-6", className)}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-muted rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-muted rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className={className}>
        <CardContent className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">{error || t("no_data")}</p>
            <Button onClick={loadData} className="mt-4">
              {t("try_again")}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { metrics, knowledgeBase, trends } = data;

  return (
    <div className={cn("space-y-6", className)}>
      {/* Period Selector */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">{t("title")}</h2>
        <div className="flex gap-2">
          {(["7d", "30d", "90d"] as const).map((p) => (
            <Button
              key={p}
              variant={period === p ? "default" : "outline"}
              size="sm"
              onClick={() => setPeriod(p)}
            >
              {t(`period_${p}`)}
            </Button>
          ))}
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t("total_interactions")}
            </CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.totalInteractions}
            </div>
            <p className="text-xs text-muted-foreground">
              {t("ai_agent_conversations")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t("satisfaction_rate")}
            </CardTitle>
            <ThumbsUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.satisfactionRate}%
            </div>
            <Progress value={metrics.satisfactionRate} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-1">
              {metrics.satisfactionRate >= 80
                ? t("excellent")
                : metrics.satisfactionRate >= 70
                  ? t("good")
                  : t("needs_improvement")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t("avg_response_time")}
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(metrics.averageResponseTime / 1000).toFixed(1)}s
            </div>
            <p className="text-xs text-muted-foreground">
              {metrics.averageResponseTime <= 2000
                ? t("fast")
                : metrics.averageResponseTime <= 3000
                  ? t("good")
                  : t("slow")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t("conversion_rate")}
            </CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.conversionRate}%</div>
            <Progress value={metrics.conversionRate} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-1">
              {t("actions_per_interaction")}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <Tabs defaultValue="performance" className="space-y-4">
        <TabsList>
          <TabsTrigger value="performance">{t("tab_performance")}</TabsTrigger>
          <TabsTrigger value="engagement">{t("tab_engagement")}</TabsTrigger>
          <TabsTrigger value="tools">{t("tab_tools")}</TabsTrigger>
          <TabsTrigger value="knowledge">{t("tab_knowledge")}</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily Trends */}
            <Card>
              <CardHeader>
                <CardTitle>{t("daily_performance")}</CardTitle>
                <CardDescription>{t("daily_performance_desc")}</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={trends.daily}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip />
                    <Legend />
                    <Bar
                      yAxisId="left"
                      dataKey="interactions"
                      fill="#8884d8"
                      name={t("interactions")}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="satisfaction"
                      stroke="#82ca9d"
                      name={t("satisfaction_percent")}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Approval Metrics */}
            <Card>
              <CardHeader>
                <CardTitle>{t("approval_metrics")}</CardTitle>
                <CardDescription>{t("approval_metrics_desc")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    {t("approval_rate")}
                  </span>
                  <span className="text-sm">{metrics.approvalRate}%</span>
                </div>
                <Progress value={metrics.approvalRate} />

                <div className="grid grid-cols-3 gap-4 mt-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {(metrics.approvalRate * metrics.totalInteractions) / 100}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("approved")}
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">
                      {metrics.totalInteractions -
                        (metrics.approvalRate * metrics.totalInteractions) /
                          100}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("rejected")}
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-muted-foreground">
                      {metrics.totalInteractions}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("total")}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="engagement" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Engagement Levels */}
            <Card>
              <CardHeader>
                <CardTitle>{t("engagement_levels")}</CardTitle>
                <CardDescription>{t("engagement_levels_desc")}</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: t("low"), value: metrics.engagementLevel.low },
                        {
                          name: t("medium"),
                          value: metrics.engagementLevel.medium,
                        },
                        {
                          name: t("high"),
                          value: metrics.engagementLevel.high,
                        },
                      ]}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name} ${((percent || 0) * 100).toFixed(0)}%`
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {[
                        { name: t("low"), value: metrics.engagementLevel.low },
                        {
                          name: t("medium"),
                          value: metrics.engagementLevel.medium,
                        },
                        {
                          name: t("high"),
                          value: metrics.engagementLevel.high,
                        },
                      ].map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Response Time Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>{t("response_performance")}</CardTitle>
                <CardDescription>
                  {t("response_performance_desc")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{t("excellent_under_2s")}</span>
                    <Badge
                      variant={
                        metrics.averageResponseTime < 2000
                          ? "default"
                          : "secondary"
                      }
                    >
                      {metrics.averageResponseTime < 2000 ? "✓" : "✗"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{t("good_2_3s")}</span>
                    <Badge
                      variant={
                        metrics.averageResponseTime >= 2000 &&
                        metrics.averageResponseTime < 3000
                          ? "default"
                          : "secondary"
                      }
                    >
                      {metrics.averageResponseTime >= 2000 &&
                      metrics.averageResponseTime < 3000
                        ? "✓"
                        : "✗"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{t("slow_over_3s")}</span>
                    <Badge
                      variant={
                        metrics.averageResponseTime >= 3000
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {metrics.averageResponseTime >= 3000 ? "!" : "✓"}
                    </Badge>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">
                      {t("current_average")}
                    </span>
                    <span className="text-sm font-bold">
                      {(metrics.averageResponseTime / 1000).toFixed(1)}s
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="tools" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{t("most_used_tools")}</CardTitle>
              <CardDescription>{t("most_used_tools_desc")}</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={metrics.topToolsUsed}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="tool" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="knowledge" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* KB Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  {t("knowledge_base_overview")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {t("total_entries")}
                    </p>
                    <p className="text-2xl font-bold">
                      {knowledgeBase.totalEntries}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {t("times_used")}
                    </p>
                    <p className="text-2xl font-bold">
                      {knowledgeBase.usageCount}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-2">
                    {t("effectiveness_score")}
                  </p>
                  <Progress value={knowledgeBase.effectivenessScore} />
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("effectiveness_score_desc")}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Top Used Entries */}
            <Card>
              <CardHeader>
                <CardTitle>{t("top_knowledge_entries")}</CardTitle>
                <CardDescription>
                  {t("top_knowledge_entries_desc")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {knowledgeBase.topUsedEntries.length > 0 ? (
                    knowledgeBase.topUsedEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between"
                      >
                        <span className="text-sm truncate mr-2">
                          {entry.question}
                        </span>
                        <Badge variant="secondary">{entry.usage}</Badge>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {t("no_usage_data")}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Optimization Suggestions */}
      {suggestions && suggestions.suggestions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5" />
              {t("optimization_suggestions")}
            </CardTitle>
            <CardDescription>
              {t("optimization_suggestions_desc")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {suggestions.suggestions.map((suggestion, index: number) => (
                <div
                  key={index}
                  className={cn(
                    "p-4 rounded-lg border",
                    suggestion.priority === "high" &&
                      "border-red-200 bg-red-50",
                    suggestion.priority === "medium" &&
                      "border-yellow-200 bg-yellow-50",
                    suggestion.priority === "low" &&
                      "border-blue-200 bg-blue-50",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {suggestion.priority === "high" && (
                        <AlertTriangle className="h-5 w-5 text-red-600" />
                      )}
                      {suggestion.priority === "medium" && (
                        <Info className="h-5 w-5 text-yellow-600" />
                      )}
                      {suggestion.priority === "low" && (
                        <Info className="h-5 w-5 text-blue-600" />
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">{suggestion.title}</h4>
                        <Badge
                          variant={
                            suggestion.priority === "high"
                              ? "destructive"
                              : suggestion.priority === "medium"
                                ? "secondary"
                                : "outline"
                          }
                        >
                          {t(`priority_${suggestion.priority}`)}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {suggestion.description}
                      </p>
                      <div className="space-y-1">
                        <p className="text-sm">
                          <strong>{t("action_label")}:</strong>{" "}
                          {suggestion.action}
                        </p>
                        <p className="text-sm">
                          <strong>{t("impact_label")}:</strong>{" "}
                          {suggestion.impact}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
