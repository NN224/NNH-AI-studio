"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { RefreshCw, Plug, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  signInWithGoogleAction,
  listGoogleAccountsAction,
  disconnectGoogleAction,
} from "@/app/actions/auth";
import type { GoogleAccountRow as Account } from "@/app/data/google-accounts";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";
import { logError } from "@/lib/logger";
import { SETTINGS_CONNECTED_PATH } from "@/lib/auth/redirect-utils";
import { GoogleAccountRow } from "./google-account-row";

function GoogleIcon({ className }: { className?: string }): React.JSX.Element {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

// Emails are Latin: keep them left-to-right inside Arabic sentences.
const addr = (chunks: React.ReactNode): React.JSX.Element => (
  <bdi dir="ltr" className="font-medium">
    {chunks}
  </bdi>
);

export function GoogleConnectionCard(): React.JSX.Element {
  const t = useTranslations("googleConnection");
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  // Kept after the dialog closes so its text does not blank during the exit animation.
  const [target, setTarget] = useState<Account | null>(null);

  const handleListError = useCallback((error: string) => {
    logError("Failed to load Google accounts:", error);
    setAccounts([]);
  }, []);

  const { execute: loadAccounts } = useServerAction(listGoogleAccountsAction, {
    showSuccessToast: false,
    showErrorToast: false,
    onSuccess: setAccounts,
    onError: handleListError,
  });

  const { execute: executeDisconnect, isPending: isDisconnecting } =
    useServerAction(disconnectGoogleAction, {
      showSuccessToast: false,
      onSuccess: () => {
        toast.success(t("disconnected_success"));
        setDialogOpen(false);
        void loadAccounts();
      },
    });

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const initiateOAuth = async (
    contextMsg: string,
    accountId?: string,
  ): Promise<void> => {
    setIsConnecting(true);
    try {
      const result = await signInWithGoogleAction({
        nextPath: SETTINGS_CONNECTED_PATH,
        accountId,
      });
      if (result.success && result.data?.authUrl) {
        window.location.href = result.data.authUrl;
      } else {
        logError(`Failed to get auth URL (${contextMsg}):`, result.error);
        setIsConnecting(false);
      }
    } catch (error) {
      logError(`Failed to initiate Google connection (${contextMsg}):`, error);
      setIsConnecting(false);
    }
  };

  const busy = isConnecting || isDisconnecting;
  const header = (
    <CardHeader>
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
          {accounts === null ? (
            <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
          ) : (
            <GoogleIcon className="h-6 w-6" />
          )}
        </div>
        <div className="space-y-1">
          <CardTitle className="text-base">{t("title")}</CardTitle>
          <CardDescription>
            {accounts === null ? t("loading_status") : t("description")}
          </CardDescription>
        </div>
      </div>
    </CardHeader>
  );

  if (accounts === null) return <Card>{header}</Card>;

  return (
    <>
      <Card>
        {header}
        <CardContent className="space-y-3">
          {accounts.some((a) => a.status === "expired") && (
            <Card size="compact">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-warning">
                    {t("connection_expired")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("expired_description")}
                  </p>
                </div>
              </div>
            </Card>
          )}

          {accounts.map((account) => (
            <GoogleAccountRow
              key={account.id}
              account={account}
              busy={busy}
              onDisconnect={(a) => {
                setTarget(a);
                setDialogOpen(true);
              }}
              onReconnect={() => void initiateOAuth("reconnect", account.id)}
            />
          ))}

          <Button
            onClick={() => void initiateOAuth("connect")}
            disabled={busy}
            variant="outline"
          >
            {isConnecting ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Plug className="h-4 w-4" />
            )}
            {accounts.length > 0 ? t("connect_another") : t("connect_google")}
          </Button>
        </CardContent>
      </Card>

      <AlertDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!isDisconnecting) setDialogOpen(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t.rich("disconnect_dialog_title", {
                email: target?.email ?? "",
                addr,
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("disconnect_dialog_desc", {
                count: target?.locationCount ?? 0,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDisconnecting}>
              {t("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDisconnecting || target === null}
              variant="destructive"
              onClick={(e) => {
                e.preventDefault();
                if (target !== null) {
                  void executeDisconnect({ accountId: target.id });
                }
              }}
            >
              {isDisconnecting ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                t("disconnect_confirm")
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
