"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  getNotificationSettingsAction,
  updateNotificationSettings,
} from "@/app/actions/notification-settings";
import { logError } from "@/lib/logger";

export function NotificationsTab(): React.JSX.Element {
  const t = useTranslations("settings_notifications");

  const [urgentReviews, setUrgentReviews] = useState<string[]>([]);
  const [newReviews, setNewReviews] = useState<string[]>([]);
  const [weeklyReport, setWeeklyReport] = useState<boolean>(true);
  const [userEmail, setUserEmail] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSettings = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await getNotificationSettingsAction({});
      if (result.success && result.data) {
        setUrgentReviews(result.data.urgentReviews ?? []);
        setNewReviews(result.data.newReviews ?? []);
        setWeeklyReport(result.data.weeklyReportEnabled ?? true);
        setUserEmail(result.data.email ?? "");
      } else {
        throw new Error(result.error ?? "Failed to load notification settings");
      }
    } catch (err) {
      logError("Failed to load notification settings:", err);
      setError(t("load_error"));
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleToggleUrgentReviews = async (checked: boolean): Promise<void> => {
    const previous = urgentReviews;
    const next = checked ? ["email"] : [];

    setUrgentReviews(next);

    try {
      const result = await updateNotificationSettings({
        urgentReviews: next,
      });

      if (!result.success) {
        throw new Error(
          result.error ?? "Failed to update notification settings",
        );
      }
    } catch (err) {
      logError("Failed to update urgent review settings:", err);
      setUrgentReviews(previous);
      toast.error(
        t.has("failed_to_save")
          ? t("failed_to_save")
          : "Could not save notification settings.",
      );
    }
  };

  const handleToggleNewReviews = async (checked: boolean): Promise<void> => {
    const previous = newReviews;
    const next = checked ? ["email"] : [];

    setNewReviews(next);

    try {
      const result = await updateNotificationSettings({
        newReviews: next,
      });

      if (!result.success) {
        throw new Error(
          result.error ?? "Failed to update notification settings",
        );
      }
    } catch (err) {
      logError("Failed to update new review settings:", err);
      setNewReviews(previous);
      toast.error(
        t.has("failed_to_save")
          ? t("failed_to_save")
          : "Could not save notification settings.",
      );
    }
  };

  const handleToggleWeeklyReport = async (checked: boolean): Promise<void> => {
    const previous = weeklyReport;
    setWeeklyReport(checked);

    try {
      const result = await updateNotificationSettings({
        weeklyReportEnabled: checked,
      });

      if (!result.success) {
        throw new Error(
          result.error ?? "Failed to update notification settings",
        );
      }
    } catch (err) {
      logError("Failed to update weekly report settings:", err);
      setWeeklyReport(previous);
      toast.error(
        t.has("failed_to_save")
          ? t("failed_to_save")
          : "Could not save notification settings.",
      );
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-lg font-medium text-white tracking-tight">
            {t("title")}
          </h2>
          <p className="text-sm text-zinc-500 mt-0.5">{t("description")}</p>
        </div>
        <Card className="bg-zinc-900/30 border-white/5 p-6">
          <div className="flex items-center justify-center py-6 gap-2 text-zinc-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">{t("loading")}</span>
          </div>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-lg font-medium text-white tracking-tight">
            {t("title")}
          </h2>
          <p className="text-sm text-zinc-500 mt-0.5">{t("description")}</p>
        </div>
        <Card className="bg-zinc-900/30 border-white/5 p-6 space-y-4">
          <div className="flex items-center gap-2 text-red-400 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void loadSettings();
            }}
            className="border-white/10 hover:bg-white/5"
          >
            {t("retry")}
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-medium text-white tracking-tight">
          {t("title")}
        </h2>
        <p className="text-sm text-zinc-500 mt-0.5">{t("description")}</p>
      </div>

      <Card className="bg-zinc-900/30 border-white/5">
        <CardHeader className="p-5 pb-3">
          <CardTitle className="text-sm font-medium text-white">
            {t("card_title")}
          </CardTitle>
          <CardDescription className="text-xs text-zinc-500">
            {t("card_description")}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-5 pt-0 space-y-3">
          <div className="flex items-center justify-between p-3.5 rounded-lg bg-zinc-900/50 border border-white/5 gap-4">
            <div className="space-y-0.5">
              <Label
                htmlFor="email-urgent-reviews"
                className="text-sm font-medium text-white cursor-pointer"
              >
                {t.has("urgent_reviews_title")
                  ? t("urgent_reviews_title")
                  : "Urgent review emails"}
              </Label>
              <p className="text-xs text-zinc-500">
                {t.has("urgent_reviews_explanation")
                  ? t("urgent_reviews_explanation")
                  : "Email me when a customer leaves a 1-2 star review"}
              </p>
            </div>
            <Switch
              id="email-urgent-reviews"
              checked={urgentReviews.includes("email")}
              onCheckedChange={(checked) => {
                void handleToggleUrgentReviews(checked);
              }}
            />
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-lg bg-zinc-900/50 border border-white/5 gap-4">
            <div className="space-y-0.5">
              <Label
                htmlFor="email-new-reviews"
                className="text-sm font-medium text-white cursor-pointer"
              >
                {t.has("new_reviews_title")
                  ? t("new_reviews_title")
                  : "New review emails"}
              </Label>
              <p className="text-xs text-zinc-500">
                {t.has("new_reviews_explanation")
                  ? t("new_reviews_explanation")
                  : "Email me about every new review"}
              </p>
            </div>
            <Switch
              id="email-new-reviews"
              checked={newReviews.includes("email")}
              onCheckedChange={(checked) => {
                void handleToggleNewReviews(checked);
              }}
            />
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-lg bg-zinc-900/50 border border-white/5 gap-4">
            <div className="space-y-0.5">
              <Label
                htmlFor="email-weekly-report"
                className="text-sm font-medium text-white cursor-pointer"
              >
                {t.has("weekly_report_label")
                  ? t("weekly_report_label")
                  : "Weekly performance email"}
              </Label>
              <p className="text-xs text-zinc-500">
                {t.has("weekly_report_desc")
                  ? t("weekly_report_desc")
                  : "Every Monday morning: your views, calls and direction requests compared with the week before."}
              </p>
            </div>
            <Switch
              id="email-weekly-report"
              checked={weeklyReport}
              onCheckedChange={(checked) => {
                void handleToggleWeeklyReport(checked);
              }}
            />
          </div>

          {userEmail ? (
            <p className="text-xs text-zinc-500 pt-1">
              {t.has("emails_go_to")
                ? t("emails_go_to", { email: userEmail })
                : `Emails go to ${userEmail}`}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <p className="text-xs text-zinc-500">{t("alerts_disclaimer")}</p>
    </div>
  );
}
