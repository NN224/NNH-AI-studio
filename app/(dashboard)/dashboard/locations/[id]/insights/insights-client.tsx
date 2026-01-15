"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Trophy,
  Eye,
  Zap,
  Plus,
  RefreshCw,
  Download,
  AlertCircle,
  CheckCircle,
  Info,
  Calendar,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LocationInsightsResult,
  KeywordData,
  AnalyticsData,
} from "@/app/data/insights"; // Import from DAL
import { cn } from "@/lib/utils";

interface InsightsClientProps {
  locationId: string;
  initialData: LocationInsightsResult;
}

export function InsightsClient({
  locationId: _locationId,
  initialData,
}: InsightsClientProps) {
  const t = useTranslations("insights");
  const [data] = useState(initialData);
  const [activeSection, setActiveSection] = useState<
    "rankings" | "performance" | "competitors"
  >("rankings");
  const [period, setPeriod] = useState("30d");

  const { stats, keywords, analytics, alerts } = data;

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Page Header */}
      <div className="shrink-0 px-6 py-5 border-b border-white/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{t("insights_and_rankings")}</h1>
            <Badge variant="secondary" className="gap-1.5">
              <BarChart3 className="h-3 w-3" />
              {t("beta")}
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-[140px]">
                <Calendar className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">{t("last_7_days")}</SelectItem>
                <SelectItem value="30d">{t("last_30_days")}</SelectItem>
                <SelectItem value="90d">{t("last_90_days")}</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              {t("export")}
            </Button>
            <Button variant="outline" size="sm">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              {t("add_keyword")}
            </Button>
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="shrink-0 px-6 py-4 border-b border-white/5">
        <div className="flex items-center gap-2 p-1 bg-zinc-900/50 rounded-xl w-fit">
          <button
            onClick={() => setActiveSection("rankings")}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all",
              activeSection === "rankings"
                ? "bg-zinc-800 text-white shadow-lg"
                : "text-zinc-500 hover:text-white",
            )}
          >
            <Trophy className="h-4 w-4" />
            {t("rank_tracking")}
            <Badge variant="secondary" className="ml-1">
              {keywords.length}
            </Badge>
          </button>
          <button
            onClick={() => setActiveSection("performance")}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all",
              activeSection === "performance"
                ? "bg-zinc-800 text-white shadow-lg"
                : "text-zinc-500 hover:text-white",
            )}
          >
            <BarChart3 className="h-4 w-4" />
            {t("performance")}
          </button>
          <button
            onClick={() => setActiveSection("competitors")}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all",
              activeSection === "competitors"
                ? "bg-zinc-800 text-white shadow-lg"
                : "text-zinc-500 hover:text-white",
            )}
          >
            <TrendingUp className="h-4 w-4" />
            {t("competitors")}
            <Badge variant="secondary" className="ml-1 text-xs">
              {t("coming_soon")}
            </Badge>
          </button>
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="shrink-0 px-6 py-4">
          {alerts.map((alert, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={cn(
                "flex items-start gap-4 p-4 rounded-xl border mb-3",
                alert.type === "warning" &&
                  "bg-amber-500/5 border-amber-500/20",
                alert.type === "success" &&
                  "bg-green-500/5 border-green-500/20",
                alert.type === "info" && "bg-blue-500/5 border-blue-500/20",
              )}
            >
              <div
                className={cn(
                  "p-2.5 rounded-lg",
                  alert.type === "warning" && "bg-amber-500/10",
                  alert.type === "success" && "bg-green-500/10",
                  alert.type === "info" && "bg-blue-500/10",
                )}
              >
                {alert.type === "warning" && (
                  <AlertCircle className="h-5 w-5 text-amber-500" />
                )}
                {alert.type === "success" && (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                )}
                {alert.type === "info" && (
                  <Info className="h-5 w-5 text-blue-500" />
                )}
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-sm mb-1">{alert.title}</h4>
                <p className="text-sm text-muted-foreground">
                  {alert.description}
                </p>
              </div>
              {alert.type !== "success" && (
                <Button size="sm" variant="outline">
                  {t("fix_this")}
                </Button>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Stats Grid */}
      <div className="shrink-0 px-6 py-4">
        <div className="grid grid-cols-4 gap-4">
          <Card className="relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-green-500 to-transparent" />
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2.5 rounded-lg bg-green-500/10">
                  <Trophy className="h-5 w-5 text-green-500" />
                </div>
                <Badge
                  variant="outline"
                  className="gap-1 bg-green-500/10 text-green-500 border-green-500/20"
                >
                  <TrendingUp className="h-3 w-3" />
                  {stats.improved > 0 ? `+${stats.improved}` : stats.improved}
                </Badge>
              </div>
              <div className="text-3xl font-bold mb-1">{stats.avgPosition}</div>
              <div className="text-sm text-muted-foreground">
                {t("avg_position")}
              </div>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-amber-500 to-transparent" />
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2.5 rounded-lg bg-amber-500/10">
                  <Trophy className="h-5 w-5 text-amber-500" />
                </div>
                <Badge
                  variant="outline"
                  className="gap-1 bg-amber-500/10 text-amber-500 border-amber-500/20"
                >
                  +{stats.top3Count}
                </Badge>
              </div>
              <div className="text-3xl font-bold mb-1">{stats.top3Count}</div>
              <div className="text-sm text-muted-foreground">
                {t("top_3_keywords")}
              </div>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden">
            <div
              className={cn(
                "absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent to-transparent",
                stats.profileViewsChange >= 0 ? "via-green-500" : "via-red-500",
              )}
            />
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2.5 rounded-lg bg-blue-500/10">
                  <Eye className="h-5 w-5 text-blue-500" />
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "gap-1",
                    stats.profileViewsChange >= 0
                      ? "bg-green-500/10 text-green-500 border-green-500/20"
                      : "bg-red-500/10 text-red-500 border-red-500/20",
                  )}
                >
                  {stats.profileViewsChange >= 0 ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {stats.profileViewsChange > 0 ? "+" : ""}
                  {stats.profileViewsChange}%
                </Badge>
              </div>
              <div className="text-3xl font-bold mb-1">
                {stats.profileViews.toLocaleString()}
              </div>
              <div className="text-sm text-muted-foreground">
                {t("profile_views")}
              </div>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden">
            <div
              className={cn(
                "absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent to-transparent",
                stats.totalActionsChange >= 0 ? "via-green-500" : "via-red-500",
              )}
            />
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2.5 rounded-lg bg-purple-500/10">
                  <Zap className="h-5 w-5 text-purple-500" />
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "gap-1",
                    stats.totalActionsChange >= 0
                      ? "bg-green-500/10 text-green-500 border-green-500/20"
                      : "bg-red-500/10 text-red-500 border-red-500/20",
                  )}
                >
                  {stats.totalActionsChange >= 0 ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {stats.totalActionsChange > 0 ? "+" : ""}
                  {stats.totalActionsChange}%
                </Badge>
              </div>
              <div className="text-3xl font-bold mb-1">
                {stats.totalActions}
              </div>
              <div className="text-sm text-muted-foreground">
                {t("total_actions")}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 px-6 pb-6 overflow-auto">
        {activeSection === "rankings" && (
          <RankingsSection keywords={keywords} />
        )}
        {activeSection === "performance" && (
          <PerformanceSection analytics={analytics} />
        )}
        {activeSection === "competitors" && <CompetitorsSection />}
      </div>
    </div>
  );
}

// Rankings Section Component
function RankingsSection({ keywords }: { keywords: KeywordData[] }) {
  const t = useTranslations("insights");

  if (keywords.length === 0) {
    return (
      <Card className="flex flex-col items-center justify-center p-12 text-center">
        <Trophy className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">{t("no_keywords_yet")}</h3>
        <p className="text-muted-foreground mb-4">{t("no_keywords_hint")}</p>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          {t("add_first_keyword")}
        </Button>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{t("keyword_rankings")}</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {t("keywords_tracked", { count: keywords.length })}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              {t("refresh_all")}
            </Button>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              {t("add_keyword")}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {keywords.map((keyword) => {
            const rankChange =
              keyword.previousRank && keyword.currentRank
                ? keyword.previousRank - keyword.currentRank
                : 0;

            return (
              <div
                key={keyword.id}
                className="flex items-center gap-4 p-4 rounded-lg border border-white/5 hover:border-white/10 hover:bg-white/[0.02] transition-all"
              >
                <div className="flex-1">
                  <div className="font-medium mb-1">{keyword.term}</div>
                  <div className="text-xs text-muted-foreground">
                    {t("last_checked")}{" "}
                    {keyword.lastCheck
                      ? new Date(keyword.lastCheck).toLocaleDateString()
                      : t("never")}
                  </div>
                </div>
                <div className="text-center min-w-[80px]">
                  <Badge
                    variant={
                      !keyword.currentRank || keyword.currentRank > 100
                        ? "secondary"
                        : keyword.currentRank <= 3
                          ? "default"
                          : keyword.currentRank <= 10
                            ? "outline"
                            : "secondary"
                    }
                    className="text-base font-bold px-3 py-1"
                  >
                    {!keyword.currentRank || keyword.currentRank > 100
                      ? "100+"
                      : `#${keyword.currentRank}`}
                  </Badge>
                </div>
                <div className="text-center min-w-[80px]">
                  {rankChange !== 0 && (
                    <Badge
                      variant="outline"
                      className={cn(
                        "gap-1",
                        rankChange > 0
                          ? "bg-green-500/10 text-green-500 border-green-500/20"
                          : "bg-red-500/10 text-red-500 border-red-500/20",
                      )}
                    >
                      {rankChange > 0 ? (
                        <>
                          <TrendingUp className="h-3 w-3" /> +{rankChange}
                        </>
                      ) : (
                        <>
                          <TrendingDown className="h-3 w-3" /> {rankChange}
                        </>
                      )}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// Performance Section Component
function PerformanceSection({ analytics }: { analytics: AnalyticsData }) {
  const t = useTranslations("insights");

  return (
    <div className="grid grid-cols-2 gap-6">
      <Card className="col-span-2">
        <CardHeader>
          <CardTitle>{t("profile_performance")}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {t("views_searches_over_time")}
          </p>
        </CardHeader>
        <CardContent>
          <div className="h-[200px] flex items-center justify-center text-muted-foreground">
            📊 {t("chart_coming_soon")}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("customer_actions")}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {t("customer_actions_desc")}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <ActionRow
            icon="🗺️"
            label={t("direction_requests")}
            value={analytics.actions.directions}
            percentage={51}
            color="cyan"
          />
          <ActionRow
            icon="📞"
            label={t("phone_calls")}
            value={analytics.actions.calls}
            percentage={38}
            color="blue"
          />
          <ActionRow
            icon="🌐"
            label={t("website_visits")}
            value={analytics.actions.website}
            percentage={11}
            color="purple"
          />
          <ActionRow
            icon="📅"
            label={t("bookings")}
            value={analytics.actions.bookings}
            percentage={0}
            color="amber"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("week_comparison")}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {t("this_week_vs_last")}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center py-12 text-muted-foreground">
            📈 {t("comparison_coming_soon")}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ActionRow({
  icon,
  label,
  value,
  percentage,
  color,
}: {
  icon: string;
  label: string;
  value: number;
  percentage: number;
  color: string;
}) {
  return (
    <div className="flex items-center gap-4">
      <div className="text-2xl">{icon}</div>
      <div className="flex-1">
        <div className="text-sm font-medium mb-2">{label}</div>
        <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full",
              color === "cyan" && "bg-cyan-500",
              color === "blue" && "bg-blue-500",
              color === "purple" && "bg-purple-500",
              color === "amber" && "bg-amber-500",
            )}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
      <div className="text-lg font-bold min-w-[40px] text-right">{value}</div>
    </div>
  );
}

// Competitors Section Component
function CompetitorsSection() {
  const t = useTranslations("insights");

  return (
    <Card className="flex flex-col items-center justify-center p-12 text-center">
      <Trophy className="h-12 w-12 text-muted-foreground mb-4" />
      <h3 className="text-lg font-semibold mb-2">{t("competitor_analysis")}</h3>
      <p className="text-muted-foreground mb-4">
        {t("competitor_analysis_desc")}
      </p>
      <Badge variant="secondary" className="text-xs">
        {t("coming_soon")}
      </Badge>
    </Card>
  );
}
