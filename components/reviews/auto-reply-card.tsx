"use client";

import { useState, useEffect } from "react";
import { Zap, Clock, MessageSquare, AlertCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import {
  getAutoReplyPreferences,
  updateAutoReplyPreferences,
} from "@/app/actions/auto-reply";
import { toast } from "sonner";

interface AutoReplyCardProps {
  locationId: string;
  repliesSentToday?: number;
  avgResponseTime?: string;
  pendingApproval?: number;
}

export function AutoReplyCard({
  locationId,
  repliesSentToday = 0,
  avgResponseTime = "< 1 hour",
  pendingApproval = 0,
}: AutoReplyCardProps) {
  const t = useTranslations("auto_reply_card");
  const [isEnabled, setIsEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Load settings
  useEffect(() => {
    async function load() {
      try {
        const result = await getAutoReplyPreferences({ locationId });
        if (result.success && result.data) {
          setIsEnabled(result.data.autonomousEnabled);
        }
      } catch {
        // Silently fail
      } finally {
        setIsLoading(false);
      }
    }
    void load();
  }, [locationId]);

  const handleToggle = async (checked: boolean) => {
    setIsSaving(true);
    try {
      const result = await updateAutoReplyPreferences({
        locationId,
        enabled: checked,
        autoReplyPositive: true,
        autoReplyNegative: true,
      });

      if (result.success) {
        setIsEnabled(checked);
        toast.success(checked ? t("enabled_success") : t("disabled_success"));
      } else {
        toast.error(result.error || t("update_failed"));
      }
    } catch {
      toast.error(t("update_failed"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className={cn(
        "bg-zinc-900/30 border rounded-xl p-4 h-full",
        isEnabled ? "border-emerald-500/30" : "border-white/10",
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center",
              isEnabled ? "bg-emerald-500/20" : "bg-zinc-800",
            )}
          >
            <Zap
              className={cn(
                "w-4 h-4",
                isEnabled ? "text-emerald-400" : "text-zinc-500",
              )}
            />
          </div>
          <span className="text-white font-semibold text-sm">{t("title")}</span>
        </div>

        <Switch
          checked={isEnabled}
          onCheckedChange={handleToggle}
          disabled={isLoading || isSaving}
        />
      </div>

      {/* Description */}
      <p className="text-zinc-400 text-xs mb-4 leading-relaxed">
        {t("description")}
      </p>

      {/* Stats */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-zinc-400">
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="text-xs">{t("replies_sent_today")}</span>
          </div>
          <span className="text-white text-sm font-medium">
            {repliesSentToday}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-zinc-400">
            <Clock className="w-3.5 h-3.5" />
            <span className="text-xs">{t("avg_response_time")}</span>
          </div>
          <span className="text-emerald-400 text-sm font-medium">
            {avgResponseTime}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-zinc-400">
            <AlertCircle className="w-3.5 h-3.5" />
            <span className="text-xs">{t("pending_approval")}</span>
          </div>
          <span
            className={cn(
              "text-sm font-medium",
              pendingApproval > 0 ? "text-amber-400" : "text-white",
            )}
          >
            {pendingApproval}
          </span>
        </div>
      </div>
    </div>
  );
}
