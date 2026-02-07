"use client";

import { useEffect, useMemo, useTransition } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Bell, Clock, Mail, AlertCircle, Info } from "lucide-react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";

import { CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { updateNotificationSettings } from "@/app/actions/notification-settings";
import { logError } from "@/lib/logger/newrelic";

// ============================================================================
// Schema & Types
// ============================================================================

const notificationFormSchema = z.object({
  urgentReviewsEnabled: z.boolean(),
  dailyDigestEnabled: z.boolean(),
  digestTime: z.string(),
  weeklyReportEnabled: z.boolean(),
});

type NotificationFormData = z.infer<typeof notificationFormSchema>;

// ============================================================================
// Time Options
// ============================================================================

const DIGEST_TIME_VALUES = [
  "06:00",
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
] as const;

const formatTimeLabel = (value: string, locale: string): string => {
  const [hours, minutes] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hours ?? 0, minutes ?? 0, 0, 0);
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
};

// ============================================================================
// Component
// ============================================================================

interface NotificationSettingsProps {
  /**
   * Initial settings loaded from Server Component
   */
  initialSettings: NotificationFormData;
}

export function NotificationSettings({
  initialSettings,
}: NotificationSettingsProps): React.JSX.Element {
  const t = useTranslations("notification_settings");
  const locale = useLocale();
  const [isPending, startTransition] = useTransition();

  const timeOptions = useMemo(
    (): Array<{ value: string; label: string }> =>
      DIGEST_TIME_VALUES.map((value): { value: string; label: string } => ({
        value,
        label: formatTimeLabel(value, locale),
      })),
    [locale],
  );

  // React Hook Form
  const {
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { isDirty },
  } = useForm<NotificationFormData>({
    resolver: zodResolver(notificationFormSchema),
    defaultValues: initialSettings,
  });

  const formValues = watch();

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    void handleSubmit(onSubmit)(event);
  };

  // Reset form with initial settings without marking as dirty
  useEffect((): void => {
    reset(initialSettings);
  }, [reset, initialSettings]);

  // Save settings
  const onSubmit = (data: NotificationFormData): void => {
    startTransition(() => {
      void (async (): Promise<void> => {
        try {
          const result = await updateNotificationSettings(data);

          if (result.success) {
            toast.success(t("settings_saved"));
            // Reset form to mark as clean after successful save
            reset(data);
          } else {
            const errorMessage = result.error ?? t("failed_to_save");
            throw new Error(errorMessage);
          }
        } catch (error) {
          logError("Failed to save notification settings:", error);
          toast.error(t("failed_to_save"));
        }
      })();
    });
  };

  return (
    <TooltipProvider>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl shadow-xl p-6 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-brand/5 to-orange-500/5 pointer-events-none" />
        <div className="relative z-10 space-y-4">
          <div className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <div className="size-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
                <Bell className="size-4 text-violet-400" />
              </div>
              <span>{t("title")}</span>
            </CardTitle>
          </div>

          <div className="space-y-4">
            <form onSubmit={handleFormSubmit} className="space-y-4">
              {/* Urgent Reviews Toggle */}
              <div className="flex items-start justify-between p-4 rounded-xl bg-red-950/20 border border-red-500/20 backdrop-blur-md">
                <div className="flex items-start gap-3 flex-1">
                  <AlertCircle className="size-5 text-red-400 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Label
                        htmlFor="urgentReviews"
                        className="text-sm font-medium text-white cursor-pointer"
                      >
                        {t("urgent_alerts")}
                      </Label>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            className="text-zinc-400 hover:text-zinc-300 transition-colors shrink-0"
                            aria-label={t("urgent_alerts_tooltip")}
                          >
                            <Info className="size-3.5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-xs">
                          <p className="text-xs">
                            {t("urgent_alerts_tooltip")}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">
                      {t("urgent_alerts_desc")}
                    </p>
                  </div>
                </div>
                <Switch
                  id="urgentReviews"
                  checked={formValues.urgentReviewsEnabled}
                  onCheckedChange={(checked) =>
                    setValue("urgentReviewsEnabled", checked, {
                      shouldDirty: true,
                    })
                  }
                />
              </div>

              {/* Daily Digest Toggle */}
              <div className="flex items-start justify-between p-4 rounded-xl bg-zinc-900/50 border border-white/5 backdrop-blur-md">
                <div className="flex items-start gap-3 flex-1">
                  <Mail className="size-5 text-violet-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <Label
                      htmlFor="dailyDigest"
                      className="text-sm font-medium text-white cursor-pointer"
                    >
                      {t("daily_digest")}
                    </Label>
                    <p className="text-xs text-zinc-400 mt-1">
                      {t("daily_digest_desc")}
                    </p>
                  </div>
                </div>
                <Switch
                  id="dailyDigest"
                  checked={formValues.dailyDigestEnabled}
                  onCheckedChange={(checked) =>
                    setValue("dailyDigestEnabled", checked, {
                      shouldDirty: true,
                    })
                  }
                />
              </div>

              {/* Digest Time Picker (only show if daily digest is enabled) */}
              {formValues.dailyDigestEnabled && (
                <div className="pl-11 pr-4 pb-3 -mt-2">
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-950/50 border border-white/5">
                    <Clock className="size-4 text-zinc-400 flex-shrink-0" />
                    <Label
                      htmlFor="digestTime"
                      className="text-xs text-zinc-400"
                    >
                      {t("send_digest_at")}
                    </Label>
                    <Select
                      value={formValues.digestTime}
                      onValueChange={(value) =>
                        setValue("digestTime", value, { shouldDirty: true })
                      }
                    >
                      <SelectTrigger
                        id="digestTime"
                        className="h-8 w-32 bg-zinc-900 border-zinc-700 text-sm"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <CustomSelectContent>
                        {timeOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </CustomSelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Weekly Report Toggle */}
              <div className="flex items-start justify-between p-4 rounded-xl bg-zinc-900/50 border border-white/5 backdrop-blur-md">
                <div className="flex items-start gap-3 flex-1">
                  <Mail className="size-5 text-blue-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <Label
                      htmlFor="weeklyReport"
                      className="text-sm font-medium text-white cursor-pointer"
                    >
                      {t("weekly_report")}
                    </Label>
                    <p className="text-xs text-zinc-400 mt-1">
                      {t("weekly_report_desc")}
                    </p>
                  </div>
                </div>
                <Switch
                  id="weeklyReport"
                  checked={formValues.weeklyReportEnabled}
                  onCheckedChange={(checked) =>
                    setValue("weeklyReportEnabled", checked, {
                      shouldDirty: true,
                    })
                  }
                />
              </div>

              {/* Save Button */}
              <div className="pt-3 border-t border-zinc-800">
                <Button
                  type="submit"
                  disabled={!isDirty || isPending}
                  isLoading={isPending}
                  loadingText={t("saving")}
                  className={cn(
                    "w-full focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    isDirty &&
                      !isPending &&
                      "shadow-[0_0_15px_rgba(139,92,246,0.3)]",
                  )}
                >
                  {t("save_settings")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </motion.div>
    </TooltipProvider>
  );
}
