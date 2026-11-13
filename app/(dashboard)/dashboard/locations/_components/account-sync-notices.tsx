"use client";

import type React from "react";
import { AlertCircle, Info, ListChecks, Loader2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { PROFILE_PICKER_HREF } from "@/lib/locations/add-location-action";
import { cn } from "@/lib/utils";
import type { AccountSyncNotices as Notices } from "@/lib/locations/account-sync-notices";

interface AccountSyncNoticesProps {
  notices: Notices;
  /** The first sync of a pending account took longer than two minutes. */
  timedOut: boolean;
  className?: string;
}

const ROW =
  "flex items-center gap-3 px-4 py-2.5 rounded-xl border text-xs text-ui-7";
const INFO_ROW = cn(ROW, "border-info-border/30 bg-info-bg/5");
const WARNING_ROW = cn(ROW, "border-warning-border/30 bg-warning-bg/10");

// Emails are Latin: keep them left-to-right inside Arabic sentences.
const addr = (chunks: React.ReactNode): React.JSX.Element => (
  <bdi dir="ltr" className="font-medium text-ui-8">
    {chunks}
  </bdi>
);

/**
 * One line per Google account whose locations are still being fetched for the
 * first time, that was synced and has no locations here, or that has profiles
 * the customer has not imported (with a button that opens the picker). First,
 * one warning per account that is no longer connected but still holds profiles.
 */
export function AccountSyncNotices({
  notices,
  timedOut,
  className,
}: AccountSyncNoticesProps): React.JSX.Element | null {
  const t = useTranslations("account_sync");
  const { pending, empty, unimported, notConnected } = notices;
  if (
    pending.length === 0 &&
    empty.length === 0 &&
    unimported.length === 0 &&
    notConnected.length === 0
  ) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("space-y-2", className)}
    >
      {notConnected.map((account) => (
        <div key={account.id} className={cn(WARNING_ROW, "flex-wrap")}>
          <AlertCircle
            className="size-4 text-warning shrink-0"
            aria-hidden="true"
          />
          <p className="flex-1 min-w-0">
            {t.rich("not_connected", {
              count: account.count,
              email: account.email,
              addr,
            })}
          </p>
          <Button variant="outline" size="xs" asChild>
            <Link href="/dashboard/settings?tab=connected">
              {t("not_connected_action")}
            </Link>
          </Button>
        </div>
      ))}
      {timedOut && pending.length > 0 ? (
        <div className={WARNING_ROW}>
          <AlertCircle
            className="size-4 text-warning shrink-0"
            aria-hidden="true"
          />
          <p className="flex-1">{t("timed_out")}</p>
        </div>
      ) : (
        pending.map((account) => (
          <div key={account.id} className={INFO_ROW}>
            <Loader2
              className="size-4 text-info shrink-0 animate-spin"
              aria-hidden="true"
            />
            <p className="flex-1">
              {t.rich("pending", { email: account.email, addr })}
            </p>
          </div>
        ))
      )}
      {unimported.map((account) => (
        <div key={account.id} className={cn(INFO_ROW, "flex-wrap")}>
          <ListChecks
            className="size-4 text-info shrink-0"
            aria-hidden="true"
          />
          <p className="flex-1 min-w-0">
            {t.rich("unimported", {
              count: account.count,
              email: account.email,
              addr,
            })}
          </p>
          <Button variant="outline" size="xs" asChild>
            <Link href={PROFILE_PICKER_HREF} scroll={false}>
              {t("unimported_action")}
            </Link>
          </Button>
        </div>
      ))}
      {empty.map((account) => (
        <div key={account.id} className={INFO_ROW}>
          <Info className="size-4 text-info shrink-0" aria-hidden="true" />
          <p className="flex-1">
            {t.rich("empty", { email: account.email, addr })}
          </p>
        </div>
      ))}
    </div>
  );
}
