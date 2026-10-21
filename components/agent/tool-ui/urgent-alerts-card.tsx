"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { AlertCircle, AlertTriangle, Clock, Star } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface UrgentAlert {
  type: "negative_review" | "trending_issue" | "no_reply_24h";
  severity: "high" | "medium";
  message: string;
  reviewId?: string;
  reviewerName?: string;
  rating?: number;
  hoursAgo?: number;
}

interface UrgentAlertsCardProps {
  alerts: UrgentAlert[];
}

export function UrgentAlertsCard({
  alerts,
}: UrgentAlertsCardProps): React.ReactElement {
  const t = useTranslations("agent");

  const getAlertMessage = (alert: UrgentAlert): string => {
    const name =
      alert.reviewerName !== undefined && alert.reviewerName.trim() !== ""
        ? alert.reviewerName
        : t("anonymous_reviewer");
    const rating = alert.rating ?? 0;
    const hours = Math.round(alert.hoursAgo ?? 0);

    switch (alert.type) {
      case "negative_review":
        return rating <= 2
          ? t("urgent_alert_negative_review", { rating, name })
          : t("urgent_alert_follow_up", { rating, name });
      case "no_reply_24h":
        return t("urgent_alert_no_reply", { rating, name, hours });
      case "trending_issue":
        return t("urgent_alert_trending_issue");
      default:
        return alert.message;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Card className="border-brand/30 bg-zinc-950/40 backdrop-blur-xl shadow-xl">
        <CardHeader className="border-b border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-red-500/15 flex items-center justify-center">
              <AlertCircle className="size-4 text-red-400" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">
                {t("urgent_findings")}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t("urgent_alerts_summary", { count: alerts.length })}
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-2 pt-4">
          {alerts.slice(0, 5).map((alert, index) => (
            <div
              key={`${alert.reviewId ?? alert.type}-${index}`}
              className={cn(
                "rounded-lg border p-3 text-sm",
                alert.severity === "high"
                  ? "border-red-500/30 bg-red-500/10"
                  : "border-amber-500/30 bg-amber-500/10",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    {alert.severity === "high" ? (
                      <AlertTriangle className="size-4 shrink-0 text-red-400" />
                    ) : (
                      <Clock className="size-4 shrink-0 text-amber-400" />
                    )}
                    <span className="font-medium text-white truncate">
                      {alert.reviewerName?.trim() !== ""
                        ? alert.reviewerName
                        : t("anonymous_reviewer")}
                    </span>
                    {(alert.rating ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs text-amber-300">
                        <Star className="size-3 fill-current" />
                        {alert.rating}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {getAlertMessage(alert)}
                  </p>
                </div>
                <Badge variant="outline" className="shrink-0">
                  {alert.severity === "high"
                    ? t("priority_high")
                    : t("priority_medium")}
                </Badge>
              </div>
            </div>
          ))}

          {alerts.length > 5 && (
            <p className="pt-1 text-center text-xs text-muted-foreground">
              {t("urgent_alerts_more", { count: alerts.length - 5 })}
            </p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
