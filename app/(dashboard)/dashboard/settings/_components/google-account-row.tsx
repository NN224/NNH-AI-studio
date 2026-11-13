"use client";

import type React from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertCircle, CheckCircle2, RefreshCw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { GoogleAccountRow as Account } from "@/app/data/google-accounts";

function StatusBadge({
  status,
}: {
  status: Account["status"];
}): React.JSX.Element {
  const t = useTranslations("googleConnection");
  if (status === "connected") {
    return (
      <Badge
        variant="outline"
        className="border-success-border/50 text-success"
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
        className="border-warning-border/50 text-warning"
      >
        <AlertCircle className="me-1 h-3 w-3" />
        {t("expired")}
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-ui-6/50 bg-ui-6/10 text-ui-7">
      <AlertCircle className="me-1 h-3 w-3" />
      {t("disconnected")}
    </Badge>
  );
}

interface GoogleAccountRowProps {
  account: Account;
  /** Another action (connect or disconnect) is running. */
  busy: boolean;
  onDisconnect: (account: Account) => void;
  onReconnect: () => void;
}

/** One connected Google login: status, last sync, NNH profiles, its action. */
export function GoogleAccountRow({
  account,
  busy,
  onDisconnect,
  onReconnect,
}: GoogleAccountRowProps): React.JSX.Element {
  const t = useTranslations("googleConnection");
  const locale = useLocale();
  const lastSynced =
    account.lastLocationsSyncAt === null
      ? t("never")
      : new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(account.lastLocationsSyncAt));

  return (
    <Card size="compact" className="gap-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1 space-y-1 text-start">
        <div className="flex flex-wrap items-center gap-2">
          <bdi dir="ltr" className="truncate text-sm font-medium">
            {account.email}
          </bdi>
          <StatusBadge status={account.status} />
        </div>
        <p className="text-xs text-muted-foreground">
          {t("profiles_count", { count: account.locationCount })}
          {" · "}
          {t("last_synced")}: {lastSynced}
        </p>
      </div>
      {account.status === "connected" ? (
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => onDisconnect(account)}
        >
          <Trash2 className="h-4 w-4" />
          {t("disconnect")}
        </Button>
      ) : (
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={onReconnect}
        >
          <RefreshCw className="h-4 w-4" />
          {t("reconnect")}
        </Button>
      )}
    </Card>
  );
}
