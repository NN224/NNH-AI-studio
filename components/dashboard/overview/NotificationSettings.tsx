"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Bell, Clock, Mail, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import {
  getNotificationSettings,
  updateNotificationSettings,
} from "@/app/actions/notification-settings";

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

const timeOptions = [
  { value: "06:00", label: "6:00 AM" },
  { value: "07:00", label: "7:00 AM" },
  { value: "08:00", label: "8:00 AM" },
  { value: "09:00", label: "9:00 AM" },
  { value: "10:00", label: "10:00 AM" },
  { value: "11:00", label: "11:00 AM" },
  { value: "12:00", label: "12:00 PM" },
];

// ============================================================================
// Component
// ============================================================================

export function NotificationSettings() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // React Hook Form
  const {
    watch,
    setValue,
    handleSubmit,
    formState: { isDirty },
  } = useForm<NotificationFormData>({
    resolver: zodResolver(notificationFormSchema),
    defaultValues: {
      urgentReviewsEnabled: true,
      dailyDigestEnabled: true,
      digestTime: "08:00",
      weeklyReportEnabled: true,
    },
  });

  const formValues = watch();

  // Load settings on mount
  useEffect(() => {
    async function loadSettings() {
      try {
        const result = await getNotificationSettings({});

        if (result.success && result.data) {
          setValue("urgentReviewsEnabled", result.data.urgentReviewsEnabled);
          setValue("dailyDigestEnabled", result.data.dailyDigestEnabled);
          setValue("digestTime", result.data.digestTime);
          setValue("weeklyReportEnabled", result.data.weeklyReportEnabled);
        }
      } catch (error) {
        console.error("Failed to load notification settings:", error);
        toast.error("Failed to load notification settings");
      } finally {
        setIsLoading(false);
      }
    }

    loadSettings();
  }, [setValue]);

  // Save settings
  const onSubmit = async (data: NotificationFormData) => {
    setIsSaving(true);

    try {
      const result = await updateNotificationSettings(data);

      if (result.success) {
        toast.success("Notification settings saved!");
      } else {
        throw new Error(result.error || "Failed to save settings");
      }
    } catch (error) {
      console.error("Failed to save notification settings:", error);
      toast.error("Failed to save notification settings");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="border-zinc-800/50 bg-zinc-900/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="size-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
              <Bell className="size-4 text-violet-400" />
            </div>
            <span>Notification Settings</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="size-6 animate-spin text-zinc-400" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-zinc-800/50 bg-zinc-900/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="size-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
            <Bell className="size-4 text-violet-400" />
          </div>
          <span>Notification Settings</span>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Urgent Reviews Toggle */}
          <div className="flex items-start justify-between p-4 rounded-lg bg-red-950/20 border border-red-500/20">
            <div className="flex items-start gap-3 flex-1">
              <AlertCircle className="size-5 text-red-400 mt-0.5 flex-shrink-0" />
              <div>
                <Label
                  htmlFor="urgentReviews"
                  className="text-sm font-medium text-white cursor-pointer"
                >
                  Urgent Review Alerts (1-2 Stars)
                </Label>
                <p className="text-xs text-zinc-400 mt-1">
                  Get instant push and email notifications for negative reviews
                </p>
              </div>
            </div>
            <Switch
              id="urgentReviews"
              checked={formValues.urgentReviewsEnabled}
              onCheckedChange={(checked) =>
                setValue("urgentReviewsEnabled", checked, { shouldDirty: true })
              }
            />
          </div>

          {/* Daily Digest Toggle */}
          <div className="flex items-start justify-between p-4 rounded-lg bg-zinc-800/30 border border-zinc-700/30">
            <div className="flex items-start gap-3 flex-1">
              <Mail className="size-5 text-violet-400 mt-0.5 flex-shrink-0" />
              <div>
                <Label
                  htmlFor="dailyDigest"
                  className="text-sm font-medium text-white cursor-pointer"
                >
                  Daily Digest Email
                </Label>
                <p className="text-xs text-zinc-400 mt-1">
                  Receive a morning summary of pending drafts and posts
                </p>
              </div>
            </div>
            <Switch
              id="dailyDigest"
              checked={formValues.dailyDigestEnabled}
              onCheckedChange={(checked) =>
                setValue("dailyDigestEnabled", checked, { shouldDirty: true })
              }
            />
          </div>

          {/* Digest Time Picker (only show if daily digest is enabled) */}
          {formValues.dailyDigestEnabled && (
            <div className="pl-11 pr-4 pb-3 -mt-2">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/20 border border-zinc-700/20">
                <Clock className="size-4 text-zinc-400 flex-shrink-0" />
                <Label htmlFor="digestTime" className="text-xs text-zinc-400">
                  Send digest at:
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
                  <SelectContent>
                    {timeOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Weekly Report Toggle */}
          <div className="flex items-start justify-between p-4 rounded-lg bg-zinc-800/30 border border-zinc-700/30">
            <div className="flex items-start gap-3 flex-1">
              <Mail className="size-5 text-blue-400 mt-0.5 flex-shrink-0" />
              <div>
                <Label
                  htmlFor="weeklyReport"
                  className="text-sm font-medium text-white cursor-pointer"
                >
                  Weekly Performance Report
                </Label>
                <p className="text-xs text-zinc-400 mt-1">
                  Get a weekly summary of reviews, ratings, and performance
                </p>
              </div>
            </div>
            <Switch
              id="weeklyReport"
              checked={formValues.weeklyReportEnabled}
              onCheckedChange={(checked) =>
                setValue("weeklyReportEnabled", checked, { shouldDirty: true })
              }
            />
          </div>

          {/* Save Button */}
          <div className="pt-3 border-t border-zinc-800">
            <Button
              type="submit"
              disabled={!isDirty || isSaving}
              isLoading={isSaving}
              loadingText="Saving..."
              className={cn(
                "w-full",
                isDirty &&
                  !isSaving &&
                  "shadow-[0_0_15px_rgba(139,92,246,0.3)]",
              )}
            >
              {isSaving ? "Saving..." : "Save Notification Settings"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
