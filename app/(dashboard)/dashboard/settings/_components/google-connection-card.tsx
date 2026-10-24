"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useTranslations, useLocale } from "next-intl";
import {
  RefreshCw,
  Plug,
  Trash2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import {
  signInWithGoogleAction,
  getGoogleConnectionStatusAction,
  disconnectGoogleAction,
} from "@/app/actions/auth";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";
import { logError } from "@/lib/logger";
import { SETTINGS_CONNECTED_PATH } from "@/lib/auth/redirect-utils";

interface ConnectionStatus {
  isConnected: boolean;
  status: "connected" | "disconnected" | "expired" | null;
  email: string | null;
  lastSyncAt: Date | null;
}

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

function StatusBadge({
  status,
  t,
}: {
  status: ConnectionStatus["status"];
  t: (key: string) => string;
}): React.JSX.Element {
  if (status === "connected") {
    return (
      <Badge
        variant="outline"
        className="border-success-border/50 bg-success-bg/10 text-success dark:text-success"
      >
        <CheckCircle2 className="me-1 h-3 w-3" />
        {t("connected")}
      </Badge>
    );
  }
  if (status === "expired") {
    return (
      <Badge
        variant="outline"
        className="border-warning-border/50 bg-warning-bg/10 text-warning dark:text-warning"
      >
        <AlertCircle className="me-1 h-3 w-3" />
        {t("expired")}
      </Badge>
    );
  }
  if (status === "disconnected") {
    return (
      <Badge variant="outline" className="border-ui-6/50 bg-ui-6/10 text-ui-7">
        <AlertCircle className="me-1 h-3 w-3" />
        {t("disconnected")}
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-muted-foreground">
      {t("not_connected")}
    </Badge>
  );
}

export function GoogleConnectionCard(): React.JSX.Element {
  const t = useTranslations("googleConnection");
  const locale = useLocale();
  const [isLoading, setIsLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnectDialogOpen, setIsDisconnectDialogOpen] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>({
    isConnected: false,
    status: null,
    email: null,
    lastSyncAt: null,
  });

  const handleStatusSuccess = useCallback((data: unknown) => {
    setConnectionStatus(data as ConnectionStatus);
    setIsLoading(false);
  }, []);

  const handleStatusError = useCallback((error: string) => {
    logError("Failed to fetch connection status:", error);
    setIsLoading(false);
  }, []);

  const { execute: executeGetStatus } = useServerAction(
    getGoogleConnectionStatusAction,
    {
      showSuccessToast: false,
      showErrorToast: false,
      onSuccess: handleStatusSuccess,
      onError: handleStatusError,
    },
  );

  const { execute: executeDisconnect, isPending: isDisconnecting } =
    useServerAction(disconnectGoogleAction, {
      showSuccessToast: false,
      onSuccess: () => {
        toast.success(t("disconnected_success"));
        setConnectionStatus((prev) => ({
          isConnected: false,
          status: "disconnected",
          email: prev.email,
          lastSyncAt: prev.lastSyncAt,
        }));
        setIsDisconnectDialogOpen(false);
      },
    });

  useEffect(() => {
    void executeGetStatus();
  }, [executeGetStatus]);

  const initiateOAuth = async (contextMsg: string): Promise<void> => {
    setIsConnecting(true);
    try {
      const result = await signInWithGoogleAction({
        nextPath: SETTINGS_CONNECTED_PATH,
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

  const formatDate = (date: Date | null): string => {
    if (!date) return t("never");
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date));
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <CardTitle className="text-base">{t("title")}</CardTitle>
              <CardDescription>{t("loading_status")}</CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>
    );
  }

  const isConnected = connectionStatus.status === "connected";
  const isDisconnectedOrExpired =
    connectionStatus.status === "disconnected" ||
    connectionStatus.status === "expired";

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ui-12 shadow-sm">
                <GoogleIcon className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-base">{t("title")}</CardTitle>
                <CardDescription>{t("description")}</CardDescription>
              </div>
            </div>
            <StatusBadge status={connectionStatus.status} t={t} />
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {(isConnected || connectionStatus.email) && (
            <div className="rounded-lg bg-muted/50 p-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {t("connected_account")}
                </span>
                <span className="font-medium">{connectionStatus.email}</span>
              </div>
              {connectionStatus.lastSyncAt && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {t("last_synced")}
                  </span>
                  <span className="font-medium">
                    {formatDate(connectionStatus.lastSyncAt)}
                  </span>
                </div>
              )}
            </div>
          )}

          {connectionStatus.status === "expired" && (
            <div className="rounded-lg border border-warning-border/50 bg-warning-bg/10 p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-warning dark:text-warning shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-warning dark:text-warning">
                    {t("connection_expired")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("expired_description")}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            {isConnected ? (
              <Button
                onClick={() => setIsDisconnectDialogOpen(true)}
                disabled={isDisconnecting || isConnecting}
                variant="outline"
                className="gap-2 border-destructive/50 text-destructive hover:bg-destructive/10"
              >
                {isDisconnecting ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                {t("disconnect")}
              </Button>
            ) : isDisconnectedOrExpired ? (
              <Button
                onClick={() => void initiateOAuth("reconnect")}
                disabled={isConnecting || isDisconnecting}
                variant="outline"
                className="gap-2 border-warning-border/50 text-warning hover:bg-warning-bg/10 dark:text-warning"
              >
                <RefreshCw
                  className={isConnecting ? "h-4 w-4 animate-spin" : "h-4 w-4"}
                />
                {t("reconnect")}
              </Button>
            ) : (
              <Button
                onClick={() => void initiateOAuth("connect")}
                disabled={isConnecting || isDisconnecting}
                className="gap-2"
              >
                {isConnecting ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Plug className="h-4 w-4" />
                )}
                {t("connect_google")}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <AlertDialog
        open={isDisconnectDialogOpen}
        onOpenChange={setIsDisconnectDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("disconnect_dialog_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("disconnect_dialog_desc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDisconnecting}>
              {t("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDisconnecting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                void executeDisconnect();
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
