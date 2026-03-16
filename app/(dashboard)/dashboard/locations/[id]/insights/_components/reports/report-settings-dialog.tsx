"use client";

import { useState, useEffect } from "react";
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
import { getReportSettings, saveReportSettings } from "@/app/actions/reports";
import { logError } from "@/lib/logger";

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
}: ReportSettingsDialogProps): React.JSX.Element {
  const t = useTranslations("insights");
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingSettings, setIsFetchingSettings] = useState(false);
  const [isEnabled, setIsEnabled] = useState(
    currentSettings?.isActive ?? false,
  );
  const [emails, setEmails] = useState(
    currentSettings?.recipients?.join(", ") ?? "",
  );
  const [emailError, setEmailError] = useState<string | null>(null);
  const hasEmailError = emailError !== null && emailError !== "";

  useEffect(() => {
    if (!open) {
      return;
    }

    let isMounted = true;

    const loadSettings = async (): Promise<void> => {
      setIsFetchingSettings(true);
      setEmailError(null);

      try {
        const result = await getReportSettings({ locationId });
        if (!isMounted) {
          return;
        }

        if (result.success && result.data) {
          setIsEnabled(result.data.isActive ?? false);
          setEmails(result.data.recipients?.join(", ") ?? "");
          return;
        }

        setIsEnabled(currentSettings?.isActive ?? false);
        setEmails(currentSettings?.recipients?.join(", ") ?? "");
        toast.error(t("report_settings_load_failed"));
      } catch (error) {
        if (!isMounted) {
          return;
        }

        logError("[ReportSettingsDialog] Failed to load settings", error);
        setIsEnabled(currentSettings?.isActive ?? false);
        setEmails(currentSettings?.recipients?.join(", ") ?? "");
        toast.error(t("report_settings_load_failed"));
      } finally {
        if (isMounted) {
          setIsFetchingSettings(false);
        }
      }
    };

    void loadSettings();

    return (): void => {
      isMounted = false;
    };
  }, [currentSettings, locationId, open, t]);

  // Basic email validation helper
  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSave = async (): Promise<void> => {
    setIsLoading(true);
    setEmailError(null);

    try {
      const recipientList = emails
        .split(",")
        .map((e) => e.trim())
        .filter((e) => e.length > 0);

      // Ensure enabled reports have at least one recipient
      if (isEnabled && recipientList.length === 0) {
        setEmailError(
          t("no_recipients") ?? "Please provide at least one recipient",
        );
        setIsLoading(false);
        return;
      }

      // Validate each email
      const invalidEmails = recipientList.filter(
        (email) => !isValidEmail(email),
      );

      if (invalidEmails.length > 0) {
        setEmailError(
          t("invalid_emails", { emails: invalidEmails.join(", ") }) ??
            `Invalid email addresses: ${invalidEmails.join(", ")}`,
        );
        setIsLoading(false);
        return;
      }

      // Deduplicate emails (case-insensitive)
      const uniqueRecipients = Array.from(
        new Set(recipientList.map((e) => e.toLowerCase())),
      );

      const result = await saveReportSettings({
        locationId,
        isActive: isEnabled,
        recipients: uniqueRecipients,
        frequency: "weekly",
      });

      if (result?.success === true) {
        toast.success(t("report_settings_saved"));
        setOpen(false);
      } else {
        toast.error(t("report_settings_save_failed"));
      }
    } catch (error) {
      logError("[ReportSettingsDialog] Failed to save settings", error);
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
            {isFetchingSettings
              ? t("loading_report_settings")
              : t("automated_email_reports_desc")}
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
              disabled={isFetchingSettings}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="emails">{t("recipients")}</Label>
            <Input
              id="emails"
              placeholder={t("recipients_placeholder")}
              value={emails}
              onChange={(e) => {
                setEmails(e.target.value);
                setEmailError(null); // Clear error on change
              }}
              disabled={!isEnabled || isFetchingSettings}
              className={hasEmailError ? "border-destructive" : ""}
            />
            {hasEmailError && (
              <p className="text-xs text-destructive">{emailError}</p>
            )}
            {!hasEmailError && (
              <p className="text-xs text-muted-foreground">
                {t("recipients_hint")}
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("cancel")}
          </Button>
          <Button
            onClick={() => {
              void handleSave();
            }}
            disabled={isLoading || isFetchingSettings}
          >
            {(isLoading || isFetchingSettings) && (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            )}
            {isFetchingSettings ? t("loading") : t("save_settings")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
