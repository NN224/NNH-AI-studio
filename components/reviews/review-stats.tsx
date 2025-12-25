"use client";

import { MessageSquare, Star, CheckCircle2, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ReviewStatsProps {
  totalReviews: number;
  averageRating: number;
  repliedPercentage: number;
  pendingCount: number;
}

export function ReviewStats({
  totalReviews,
  averageRating,
  repliedPercentage,
  pendingCount,
}: ReviewStatsProps) {
  const stats = [
    {
      title: "Total Reviews",
      value: totalReviews.toLocaleString(),
      icon: MessageSquare,
      iconColor: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-100 dark:bg-blue-950/30",
    },
    {
      title: "Average Rating",
      value: averageRating.toFixed(1),
      icon: Star,
      iconColor: "text-yellow-600 dark:text-yellow-400",
      bgColor: "bg-yellow-100 dark:bg-yellow-950/30",
      suffix: "/5.0",
    },
    {
      title: "Replied",
      value: `${repliedPercentage}%`,
      icon: CheckCircle2,
      iconColor: "text-green-600 dark:text-green-400",
      bgColor: "bg-green-100 dark:bg-green-950/30",
    },
    {
      title: "Pending",
      value: pendingCount.toLocaleString(),
      icon: Clock,
      iconColor: "text-orange-600 dark:text-orange-400",
      bgColor: "bg-orange-100 dark:bg-orange-950/30",
      alert: pendingCount > 0,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <Card
            key={index}
            className={cn(
              "transition-all hover:shadow-md",
              stat.alert && "border-orange-500/30"
            )}
          >
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-muted-foreground mb-2">
                    {stat.title}
                  </p>
                  <div className="flex items-baseline gap-1">
                    <h3 className="text-3xl font-bold tracking-tight">
                      {stat.value}
                    </h3>
                    {stat.suffix && (
                      <span className="text-lg text-muted-foreground">
                        {stat.suffix}
                      </span>
                    )}
                  </div>
                </div>
                <div
                  className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-lg",
                    stat.bgColor
                  )}
                >
                  <Icon className={cn("h-6 w-6", stat.iconColor)} />
                </div>
              </div>
              {stat.alert && pendingCount > 0 && (
                <div className="mt-3 flex items-center gap-1.5 text-xs text-orange-600 dark:text-orange-400">
                  <div className="h-1.5 w-1.5 rounded-full bg-orange-600 dark:bg-orange-400 animate-pulse"></div>
                  Needs attention
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
