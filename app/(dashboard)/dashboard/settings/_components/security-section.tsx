"use client";

import React, { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { useTranslations } from "next-intl";
import { AlertCircle, Shield } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getAccountSecurityInfoAction,
  changePasswordAction,
} from "@/app/actions/account-security";
import { logError } from "@/lib/logger";

interface SecurityInfo {
  hasPassword: boolean;
  signInMethods: string[];
}

type MaybeActionState<T> = T | { success: boolean; data?: T; error?: string };

function unwrapResult<T>(
  result: MaybeActionState<T>,
  fallbackError: string,
): T {
  if (result && typeof result === "object" && "success" in result) {
    const actionResult = result as {
      success: boolean;
      data?: T;
      error?: string;
    };
    if (!actionResult.success) {
      throw new Error(actionResult.error || fallbackError);
    }
    return actionResult.data as T;
  }
  return result as T;
}

export function SecuritySection(): React.JSX.Element {
  const t = useTranslations("settings");
  const tCommon = useTranslations("common");

  const [isLoading, setIsLoading] = useState(true);
  const [securityInfo, setSecurityInfo] = useState<SecurityInfo | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadSecurityInfo(): Promise<void> {
      try {
        const result = await getAccountSecurityInfoAction();
        const data = unwrapResult<SecurityInfo>(
          result,
          tCommon("action_failed"),
        );
        if (!cancelled && data) {
          setSecurityInfo(data);
        }
      } catch (err) {
        logError("Failed to load security info:", err);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }
    void loadSecurityInfo();
    return (): void => {
      cancelled = true;
    };
  }, [tCommon]);

  const handleUpdatePassword = async (): Promise<void> => {
    setPasswordError("");

    const hasPassword = securityInfo?.hasPassword ?? false;

    if (hasPassword && !currentPassword) {
      setPasswordError(t("current_password_required"));
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError(t("password_min_length"));
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(t("passwords_dont_match"));
      return;
    }

    setIsUpdatingPassword(true);

    try {
      const result = await changePasswordAction({
        currentPassword: hasPassword ? currentPassword : undefined,
        newPassword,
      });
      unwrapResult(result, tCommon("action_failed"));

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSecurityInfo((prev) =>
        prev
          ? { ...prev, hasPassword: true }
          : { hasPassword: true, signInMethods: ["email"] },
      );
      toast.success(t("password_updated"));
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : t("password_update_failed");
      setPasswordError(msg);
      toast.error(msg);
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const hasPassword = securityInfo?.hasPassword ?? false;

  return (
    <section id="security" className="space-y-5 pt-8 border-t border-ui-12/5">
      <div>
        <h2 className="text-lg font-medium text-ui-12 tracking-tight">
          {t("security")}
        </h2>
        <p className="text-sm text-ui-6 mt-0.5">{t("security_desc")}</p>
      </div>

      <Card size="compact" className="border-ui-12/5 p-5 space-y-4">
        {!isLoading && !hasPassword && (
          <div className="flex items-start gap-3 p-3.5 rounded-lg bg-info-bg/10 border border-info-border/20 text-info">
            <Shield className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed">
              {t("google_signin_password_hint")}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hasPassword && (
            <div className="md:col-span-2">
              <label className="block text-caption font-medium text-ui-7 mb-1.5 uppercase tracking-wider">
                {t("current_password")}
              </label>
              <Input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={isLoading}
                className="w-full py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-caption font-medium text-ui-7 mb-1.5 uppercase tracking-wider">
              {t("new_password")}
            </label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={isLoading}
              className="w-full py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-caption font-medium text-ui-7 mb-1.5 uppercase tracking-wider">
              {t("confirm_password")}
            </label>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isLoading}
              className="w-full py-2 text-sm"
            />
          </div>
        </div>

        {passwordError && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-danger-bg/10 border border-danger-border/20">
            <AlertCircle className="w-4 h-4 text-danger flex-shrink-0" />
            <p className="text-sm text-danger">{passwordError}</p>
          </div>
        )}
      </Card>

      <div className="pt-3 flex justify-end border-t border-ui-12/5">
        <Button
          onClick={() => void handleUpdatePassword()}
          disabled={
            isLoading ||
            !newPassword ||
            !confirmPassword ||
            (hasPassword && !currentPassword)
          }
          isLoading={isUpdatingPassword}
          loadingText={t("updating")}
        >
          {t("update_password")}
        </Button>
      </div>
    </section>
  );
}
