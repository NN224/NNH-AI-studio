"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { BellRing, Mail, Smartphone, CalendarDays } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

interface NotificationPreferences {
  emailEnabled: boolean;
  pushEnabled: boolean;
  dailyDigest: boolean;
  digestTime: string;
  negativeReviewAlerts: boolean;
  weeklyReport: boolean;
}

interface NotificationPreferencesCardProps {
  preferences: NotificationPreferences;
  updated?: boolean;
}

export function NotificationPreferencesCard({
  preferences,
  updated = false,
}: NotificationPreferencesCardProps): React.ReactElement {
  const t = useTranslations("agent");

  const items = [
    {
      key: "email",
      icon: Mail,
      label: t("notification_pref_email"),
      enabled: preferences.emailEnabled,
    },
    {
      key: "push",
      icon: Smartphone,
      label: t("notification_pref_push"),
      enabled: preferences.pushEnabled,
    },
    {
      key: "daily-digest",
      icon: CalendarDays,
      label: t("notification_pref_daily_digest"),
      enabled: preferences.dailyDigest,
      detail: preferences.dailyDigest ? preferences.digestTime : undefined,
    },
    {
      key: "negative-reviews",
      icon: BellRing,
      label: t("notification_pref_negative_reviews"),
      enabled: preferences.negativeReviewAlerts,
    },
    {
      key: "weekly-report",
      icon: CalendarDays,
      label: t("notification_pref_weekly_report"),
      enabled: preferences.weeklyReport,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Card className="border-brand/30 bg-zinc-950/40 backdrop-blur-xl shadow-xl">
        <CardHeader className="border-b border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-brand/15 flex items-center justify-center">
              <BellRing className="size-4 text-brand" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">
                {t("notification_pref_title")}
              </h4>
              <p className="text-xs text-muted-foreground">
                {updated
                  ? t("notification_pref_updated")
                  : t("notification_pref_summary")}
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-2 pt-4">
          {items.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between rounded-lg border border-white/8 bg-white/5 p-3"
            >
              <div className="flex items-center gap-3">
                <item.icon className="size-4 text-brand" />
                <div>
                  <p className="text-sm font-medium text-white">{item.label}</p>
                  {item.detail !== undefined && item.detail !== "" && (
                    <p className="text-xs text-muted-foreground">
                      {t("notification_pref_digest_time", {
                        time: item.detail,
                      })}
                    </p>
                  )}
                </div>
              </div>
              <Badge variant="outline">
                {item.enabled ? t("enabled") : t("disabled")}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </motion.div>
  );
}
