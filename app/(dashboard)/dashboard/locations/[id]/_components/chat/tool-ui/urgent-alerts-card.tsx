"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { AlertCircle, AlertTriangle, Clock, Star } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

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
      <Card>
        <CardHeader className="border-b border-ui-12/5 pb-3">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-ui-3 flex items-center justify-center">
              <AlertCircle className="size-4 text-danger" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-ui-12">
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
            <Card
              key={`${alert.reviewId ?? alert.type}-${index}`}
              size="compact"
              className="p-3 text-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    {alert.severity === "high" ? (
                      <AlertTriangle className="size-4 shrink-0 text-danger" />
                    ) : (
                      <Clock className="size-4 shrink-0 text-warning" />
                    )}
                    <span className="font-medium text-ui-12 truncate">
                      {alert.reviewerName?.trim() !== ""
                        ? alert.reviewerName
                        : t("anonymous_reviewer")}
                    </span>
                    {(alert.rating ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs text-warning tabular-nums">
                        <Star className="size-3 fill-current" />
                        {alert.rating}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ui-8 leading-relaxed">
                    {getAlertMessage(alert)}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={
                    alert.severity === "high"
                      ? "shrink-0 text-danger"
                      : "shrink-0 text-warning"
                  }
                >
                  {alert.severity === "high"
                    ? t("priority_high")
                    : t("priority_medium")}
                </Badge>
              </div>
            </Card>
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
