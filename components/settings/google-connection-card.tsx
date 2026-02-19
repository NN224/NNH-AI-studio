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
import { Badge } from "@/components/ui/badge";
import {
  signInWithGoogleAction,
  getGoogleConnectionStatusAction,
  disconnectGoogleAction,
} from "@/app/actions/auth";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";
import { logError } from "@/lib/logger";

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
        className="border-green-500/50 bg-green-500/10 text-green-600 dark:text-green-400"
      >
        <CheckCircle2 className="mr-1 h-3 w-3" />
        {t("connected")}
      </Badge>
    );
  }

  if (status === "expired") {
    return (
      <Badge
        variant="outline"
        className="border-yellow-500/50 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400"
      >
        <AlertCircle className="mr-1 h-3 w-3" />
        {t("expired")}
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
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>({
    isConnected: false,
    status: null,
    email: null,
    lastSyncAt: null,
  });

  // Memoize callbacks to prevent infinite loops
  const handleStatusSuccess = useCallback((data: unknown) => {
    setConnectionStatus(data as ConnectionStatus);
    setIsLoading(false);
  }, []);

  const handleStatusError = useCallback((error: string) => {
    logError("Failed to fetch connection status:", error);
    setIsLoading(false);
  }, []);

  // ✅ Use Safe Action hook for getting connection status
  const { execute: executeGetStatus } = useServerAction(
    getGoogleConnectionStatusAction,
    {
      showSuccessToast: false,
      showErrorToast: false,
      onSuccess: handleStatusSuccess,
      onError: handleStatusError,
    },
  );

  // ✅ Use Safe Action hook for disconnect
  const { execute: executeDisconnect, isPending: isDisconnecting } =
    useServerAction(disconnectGoogleAction, {
      showSuccessToast: false,
      onSuccess: () => {
        // Show translated success message
        toast.success(t("disconnected_success"));
        // Update local state after successful disconnect
        setConnectionStatus({
          isConnected: false,
          status: "disconnected",
          email: connectionStatus.email,
          lastSyncAt: connectionStatus.lastSyncAt,
        });
      },
    });

  useEffect(() => {
    // ✅ FIXED: Call with no arguments (z.void() schema)
    // Don't include executeGetStatus in deps to prevent infinite loops
    // The execute function is stable thanks to useRef in useServerAction
    void executeGetStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  const handleConnect = async (): Promise<void> => {
    setIsConnecting(true);
    try {
      const result = await signInWithGoogleAction();

      if (
        result.success &&
        result.data?.authUrl !== undefined &&
        result.data.authUrl !== ""
      ) {
        // Force navigation to Google OAuth page
        window.location.href = result.data.authUrl;
      } else {
        logError("❌ Failed to get auth URL:", result.error);
        setIsConnecting(false);
      }
    } catch (error) {
      logError("Failed to initiate Google connection:", error);
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async (): Promise<void> => {
    // ✅ FIXED: Call with no arguments (z.void() schema)
    await executeDisconnect();
  };

  const handleReconnect = async (): Promise<void> => {
    setIsConnecting(true);
    try {
      const result = await signInWithGoogleAction();

      if (
        result.success &&
        result.data?.authUrl !== undefined &&
        result.data.authUrl !== ""
      ) {
        // Force navigation to Google OAuth page
        window.location.href = result.data.authUrl;
      } else {
        logError("❌ Failed to get auth URL:", result.error);
        setIsConnecting(false);
      }
    } catch (error) {
      logError("Failed to reconnect Google account:", error);
      setIsConnecting(false);
    }
  };

  const formatDate = (date: Date | null): string => {
    if (!date) return t("never");
    return new Date(date).toLocaleDateString(
      locale === "ar" ? "ar-SA" : "en-US",
      {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      },
    );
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

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white shadow-sm">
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
        {connectionStatus.isConnected && (
          <div className="rounded-lg bg-muted/50 p-4 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {t("connected_account")}
              </span>
              <span className="font-medium">{connectionStatus.email}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{t("last_synced")}</span>
              <span className="font-medium">
                {formatDate(connectionStatus.lastSyncAt)}
              </span>
            </div>
          </div>
        )}

        {connectionStatus.status === "expired" && (
          <div className="rounded-lg border border-yellow-500/50 bg-yellow-500/10 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-yellow-600 dark:text-yellow-400">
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
          {!connectionStatus.status ||
          connectionStatus.status === "disconnected" ? (
            <Button
              onClick={() => void handleConnect()}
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
          ) : connectionStatus.status === "expired" ? (
            <Button
              onClick={() => void handleReconnect()}
              disabled={isConnecting || isDisconnecting}
              variant="outline"
              className="gap-2 border-yellow-500/50 text-yellow-600 hover:bg-yellow-500/10 dark:text-yellow-400"
            >
              {isConnecting ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              {t("reconnect")}
            </Button>
          ) : (
            <Button
              onClick={() => void handleDisconnect()}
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
          )}
        </div>
      </CardContent>
    </Card>
  );
}
