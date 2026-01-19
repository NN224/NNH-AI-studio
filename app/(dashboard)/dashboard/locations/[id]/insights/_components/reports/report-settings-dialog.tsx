"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Mail, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { saveReportSettings } from "@/app/actions/reports";

interface ReportSettingsDialogProps {
  locationId: string;
  currentSettings?: {
    isActive: boolean;
    recipients: string[];
  };
}

export function ReportSettingsDialog({
  locationId,
  currentSettings,
}: ReportSettingsDialogProps) {
  const t = useTranslations("insights");
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isEnabled, setIsEnabled] = useState(
    currentSettings?.isActive ?? false,
  );
  const [emails, setEmails] = useState(
    currentSettings?.recipients?.join(", ") || "",
  );

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const recipientList = emails
        .split(",")
        .map((e) => e.trim())
        .filter((e) => e);

      const result = await saveReportSettings({
        locationId,
        isActive: isEnabled,
        recipients: recipientList,
        frequency: "weekly",
      });

      if (result?.success) {
        toast.success(t("report_settings_saved"));
        setOpen(false);
      } else {
        toast.error(t("report_settings_save_failed"));
      }
    } catch (error) {
      console.error("[ReportSettingsDialog] Failed to save settings", error);
      toast.error(t("report_settings_save_failed"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          aria-label={t("scheduled_reports")}
        >
          <Mail className="h-4 w-4" />
          <span className="hidden sm:inline">{t("scheduled_reports")}</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("automated_email_reports")}</DialogTitle>
          <DialogDescription>
            {t("automated_email_reports_desc")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="flex items-center justify-between space-x-2">
            <Label htmlFor="reports-active" className="flex flex-col space-y-1">
              <span>{t("enable_weekly_reports")}</span>
              <span className="font-normal text-xs text-muted-foreground">
                {t("sent_every_monday")}
              </span>
            </Label>
            <Switch
              id="reports-active"
              checked={isEnabled}
              onCheckedChange={setIsEnabled}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="emails">{t("recipients")}</Label>
            <Input
              id="emails"
              placeholder={t("recipients_placeholder")}
              value={emails}
              onChange={(e) => setEmails(e.target.value)}
              disabled={!isEnabled}
            />
            <p className="text-xs text-muted-foreground">
              {t("recipients_hint")}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("cancel")}
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {t("save_settings")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
