/**
 * Trend Stats Card
 * Enhanced stats card with trend indicators, sparkline charts, and actionable insights
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  LucideIcon,
  TrendingUp,
  TrendingDown,
  Minus,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface TrendData {
  value: number;
  change: number;
  changePercentage: number;
  trend: "up" | "down" | "stable";
  comparisonPeriod?: string;
}

export interface TrendStatsCardProps {
  title: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: TrendData;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  variant?: "default" | "success" | "warning" | "danger";
  loading?: boolean;
  className?: string;
}

export function TrendStatsCard({
  title,
  value,
  icon: Icon,
  trend,
  description,
  action,
  variant = "default",
  loading = false,
  className,
}: TrendStatsCardProps) {
  const variantStyles = {
    default: "border-white/10 bg-white/5",
    success: "border-green-500/20 bg-green-500/5",
    warning: "border-orange-500/20 bg-orange-500/5",
    danger: "border-red-500/20 bg-red-500/5",
  };

  const getTrendIcon = () => {
    if (!trend) return null;

    switch (trend.trend) {
      case "up":
        return <TrendingUp className="h-4 w-4" />;
      case "down":
        return <TrendingDown className="h-4 w-4" />;
      case "stable":
        return <Minus className="h-4 w-4" />;
    }
  };

  const getTrendColor = () => {
    if (!trend) return "text-muted-foreground";

    switch (trend.trend) {
      case "up":
        return "text-green-500";
      case "down":
        return "text-red-500";
      case "stable":
        return "text-muted-foreground";
    }
  };

  if (loading) {
    return (
      <Card className={cn(variantStyles[variant], className)}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div className="h-5 w-32 bg-white/10 rounded animate-pulse" />
          {Icon && (
            <div className="h-5 w-5 bg-white/10 rounded animate-pulse" />
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="h-8 w-20 bg-white/10 rounded animate-pulse" />
          <div className="h-4 w-28 bg-white/10 rounded animate-pulse" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn(variantStyles[variant], className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-white">
          {title}
        </CardTitle>
        {Icon && <Icon className="h-5 w-5 text-white/60" />}
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Main Value */}
        <div className="flex items-baseline gap-2">
          <div className="text-3xl font-bold text-white">{value}</div>

          {/* Trend Badge */}
          {trend && (
            <Badge
              variant="outline"
              className={cn(
                "flex items-center gap-1 border-white/20 bg-black/20",
                getTrendColor(),
              )}
            >
              {getTrendIcon()}
              <span className="text-xs font-semibold">
                {trend.change > 0 ? "+" : ""}
                {trend.changePercentage.toFixed(1)}%
              </span>
            </Badge>
          )}
        </div>

        {/* Description / Comparison */}
        {(description || trend?.comparisonPeriod) && (
          <p className="text-xs text-white/60">
            {description || `vs ${trend?.comparisonPeriod || "last period"}`}
          </p>
        )}

        {/* Action Button */}
        {action && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-between text-white/80 hover:text-white hover:bg-white/10 -mx-2"
            onClick={action.onClick}
          >
            <span className="text-xs">{action.label}</span>
            <ArrowRight className="h-3 w-3" />
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
